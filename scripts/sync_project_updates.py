import argparse
import hashlib
import json
import os
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


PUBLIC_REPOS = {
    "lufelnet": "absolroot/lufelnet",
    "ntfs-tracer": "absolroot/NTFS-Tracer",
    "mail-viewer": "absolroot/Mail-Evidence",
}
LEAKDEX_VERSION_URL = "https://leakdex.co.kr/version.json"
SEOUL = timezone(timedelta(hours=9), "KST")
JOB_STATES = ("updated", "unchanged", "empty", "failed")
MAX_RESPONSE_BYTES = 2_000_000


class SameHostRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme != "https" or urlsplit(req.full_url).netloc != urlsplit(newurl).netloc:
            raise HTTPError(req.full_url, code, "Cross-origin redirect rejected", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


opener = build_opener(SameHostRedirects())


def format_time(value):
    return value.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def parse_time(value):
    timestamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if timestamp.tzinfo is None:
        raise ValueError("Missing timezone")
    return timestamp


def build_request(url, token=None):
    headers = {"Accept": "application/json", "User-Agent": "AbsolRoot-Portfolio"}
    if urlsplit(url).hostname == "api.github.com":
        headers["Accept"] = "application/vnd.github+json"
        headers["X-GitHub-Api-Version"] = "2022-11-28"
        if token:
            headers["Authorization"] = f"Bearer {token}"
    return Request(url, headers=headers)


def fetch_json(url, token=None, allow_missing=False):
    for attempt in range(1, 4):
        try:
            with opener.open(build_request(url, token), timeout=12) as response:
                raw = response.read(MAX_RESPONSE_BYTES + 1)
                if len(raw) > MAX_RESPONSE_BYTES:
                    raise ValueError("Response exceeds size limit")
                return json.loads(raw), attempt
        except HTTPError as error:
            if error.code == 404 and allow_missing:
                return None, attempt
            reason = f"HTTP {error.code}"
            retryable = error.code in {408, 429, 500, 502, 503, 504}
        except (OSError, URLError):
            reason = "Network request failed"
            retryable = True
        except (ValueError, UnicodeError):
            reason = "Invalid JSON response"
            retryable = False
        if not retryable or attempt == 3:
            raise FetchError(reason, attempt)
        time.sleep(attempt)


class FetchError(Exception):
    def __init__(self, reason, attempts):
        super().__init__(reason)
        self.attempts = attempts


def read_commit(data, repo):
    commit = data[0]
    sha = commit["sha"]
    if len(sha) != 40 or any(character not in "0123456789abcdef" for character in sha):
        raise ValueError("Invalid commit SHA")
    timestamp = parse_time(commit["commit"]["committer"]["date"])
    return {"id": sha, "date": format_time(timestamp), "url": f"https://github.com/{repo}/commit/{sha}"}


def read_release(data, repo):
    if data is None:
        return None
    tag = data["tag_name"]
    if data.get("draft") or data.get("prerelease") or not 1 <= len(tag) <= 80 or not tag.isprintable():
        raise ValueError("Invalid public release")
    timestamp = parse_time(data["published_at"])
    return {
        "tag": tag, "date": format_time(timestamp),
        "url": f"https://github.com/{repo}/releases/tag/{quote(tag, safe='')}",
    }


def read_leakdex(data, previous, started):
    if data["mode"] != "production":
        raise ValueError("Unexpected deployment mode")
    version = data["version"]
    request_id = data["requestId"]
    if not all(isinstance(value, str) and 0 < len(value) <= 200 for value in (version, request_id)):
        raise ValueError("Invalid public deployment marker")
    fingerprint = hashlib.sha256(f"{version}\n{request_id}".encode("utf-8")).hexdigest()
    if previous and previous["fingerprint"] == fingerprint:
        return previous
    return {"fingerprint": fingerprint, "detectedAt": format_time(started), "url": "https://leakdex.co.kr/"}


def load_snapshot(path):
    if not path.exists():
        return {"schemaVersion": 1, "projects": {}}
    snapshot = json.loads(path.read_text(encoding="utf-8"))
    if snapshot["schemaVersion"] != 1 or not isinstance(snapshot["projects"], dict):
        raise ValueError("Unsupported project snapshot")
    if "verifiedAt" in snapshot:
        parse_time(snapshot["verifiedAt"])
    return snapshot


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as file:
        tmp = Path(file.name)
        json.dump(value, file, ensure_ascii=False, indent=2, sort_keys=True)
        file.write("\n")
    try:
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def apply_source(project, field, url, decode, records, snapshot, token, allow_missing=False):
    current = snapshot.get(project, {})
    previous = current.get(field)
    result = {"project": project, "source": field, "attempts": 1}
    records.append(result)
    try:
        response, attempts = fetch_json(url, token, allow_missing)
        result["attempts"] = attempts
        value = decode(response)
    except FetchError as error:
        result.update(status="failed", attempts=error.attempts, error=str(error), retained=previous is not None)
        return False
    except (KeyError, IndexError, ValueError, TypeError, AttributeError):
        result.update(status="failed", error="Unexpected source data", retained=previous is not None)
        return False
    if value is None and previous is None:
        result["status"] = "empty"
    elif value == previous:
        result["status"] = "unchanged"
    else:
        result["status"] = "updated"
        if value is None:
            current.pop(field, None)
        else:
            current[field] = value
        if current:
            snapshot[project] = current
        else:
            snapshot.pop(project, None)
    return True


def synchronize(snapshot, token, started):
    projects = snapshot["projects"]
    records = []
    for project, repo in PUBLIC_REPOS.items():
        base = f"https://api.github.com/repos/{repo}"
        commit_ok = apply_source(project, "commit", base + "/commits?per_page=1",
                                 lambda data: read_commit(data, repo), records, projects, token)
        apply_source(project, "release", base + "/releases/latest",
                     lambda data: read_release(data, repo), records, projects, token, allow_missing=commit_ok)
    previous = projects.get("leakdex", {}).get("deployment")
    apply_source("leakdex", "deployment", LEAKDEX_VERSION_URL,
                 lambda data: read_leakdex(data, previous, started), records, projects, None)
    return records


def next_scheduled_after(now):
    local = now.astimezone(SEOUL)
    slot = local.replace(hour=local.hour - local.hour % 3, minute=17, second=0, microsecond=0)
    return slot + timedelta(hours=3) if slot <= local else slot


def write_summary(report):
    lines = [
        "## Portfolio source refresh",
        "",
        f"Run {report['runId']} · attempt {report['runAttempt']} · {report['event']} · **{report['status']}**",
        "",
        f"Started {report['startedAt']} · finished {report['finishedAt']}",
        f"Next scheduled slot: {report['nextScheduledKst']} (KST). GitHub may queue it later.",
        f"Snapshot changed: {report['snapshotChanged']} · deployment: {report['deployment']}",
        "",
        "| Project | Source | Status | Attempts | Details |",
        "| --- | --- | --- | --- | --- |",
    ]
    for record in report["sources"]:
        details = record.get("error", "")
        if record.get("retained"):
            details += "; previous data retained"
        lines.append(f"| {record['project']} | {record['source']} | {record['status']} | {record['attempts']} | {details} |")
    if "error" in report:
        lines.extend(["", report["error"]])
    output = "\n".join(lines) + "\n"
    print(output)
    if summary := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary, "a", encoding="utf-8") as file:
            file.write(output)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--snapshot", type=Path, default=Path("taste/project-updates.json"))
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--event", choices=("schedule", "push", "workflow_dispatch", "local"), default="local")
    args = parser.parse_args()
    started = datetime.now(timezone.utc)
    records = []
    changed = False
    snapshot = None
    error = None
    try:
        snapshot = load_snapshot(args.snapshot)
        records = synchronize(snapshot, os.environ.get("GITHUB_TOKEN"), started)
        changed = any(record["status"] == "updated" for record in records)
        all_failed = all(record["status"] == "failed" for record in records)
        checked = snapshot.get("verifiedAt")
        heartbeat_due = not checked or started - parse_time(checked) >= timedelta(days=30)
        if not all_failed and (changed or heartbeat_due):
            snapshot["verifiedAt"] = format_time(started)
            write_json(args.snapshot, snapshot)
            changed = True
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        error = "Cannot read or write the portfolio snapshot"
    counts = {state: sum(record["status"] == state for record in records) for state in JOB_STATES}
    if error or counts["failed"] == len(records):
        status = "failed"
    elif counts["failed"]:
        status = "partial"
    else:
        status = "completed"
    publish = not error and (changed or args.event in {"push", "workflow_dispatch"}) and bool(snapshot and snapshot["projects"])
    finished = datetime.now(timezone.utc)
    report = {
        "runId": os.environ.get("GITHUB_RUN_ID", f"local-{format_time(started)}"),
        "runAttempt": os.environ.get("GITHUB_RUN_ATTEMPT", "1"),
        "event": args.event, "startedAt": format_time(started), "finishedAt": format_time(finished),
        "status": status, "counts": counts, "sources": records, "snapshotChanged": changed,
        "deployment": "requested" if publish else "skipped",
        "nextScheduledKst": next_scheduled_after(finished).isoformat(timespec="minutes"),
    }
    if error:
        report["error"] = error
    write_json(args.report, report)
    write_summary(report)
    if output := os.environ.get("GITHUB_OUTPUT"):
        with open(output, "a", encoding="utf-8") as file:
            file.write(f"publish={str(publish).lower()}\nstatus={status}\n")
    return int(status == "failed" and not publish)


if __name__ == "__main__":
    sys.exit(main())
