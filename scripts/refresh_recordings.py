"""Refresh the two project recordings from released README walkthroughs."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

SITE = Path(__file__).resolve().parents[1] / "taste"
FPS = 60


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def probe(file):
    stream = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,duration,pix_fmt", "-of", "json", file,
    ])
    return json.loads(stream)["streams"][0]


def encode(repo, name, slug, stage):
    source = repo / "docs/media/features"
    key = name + "-walkthrough"
    meta = json.loads((source / "overviews.json").read_text(encoding="utf8"))[key]
    gif, png = [source / f"{key}.{ext}" for ext in ("gif", "png")]
    if digest(gif) != meta["gif"] or digest(png) != meta["png"]:
        raise ValueError(f"{name} walkthrough and manifest do not match")
    video, poster = [stage / f"{slug}.{ext}" for ext in ("mp4", "webp")]
    ffmpeg = ["ffmpeg", "-nostdin", "-loglevel", "error", "-xerror"]
    subprocess.run([*ffmpeg, "-ignore_loop", "1", "-min_delay", "1", "-i", gif,
                    "-an", "-vf", f"fps={FPS},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                    "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-threads", "6",
                    "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
                    "-movflags", "+faststart", video], check=True)
    subprocess.run([*ffmpeg, "-i", png, "-frames:v", "1", "-c:v", "libwebp",
                    "-lossless", "1", "-compression_level", "6", poster], check=True)
    film, still = probe(video), probe(poster)
    w, h = meta["size"]
    if [film["width"], film["height"]] != [w, h] or still["width"] * h != still["height"] * w:
        raise ValueError(f"{slug} recording and poster geometry do not match")
    if abs(float(film["duration"]) - meta["ms"] / 1000) > 1 / FPS or film["pix_fmt"] != "yuv420p":
        raise ValueError(f"{slug} playback does not match the walkthrough")
    print(slug, film, "poster", still, flush=True)
    return video, poster, f"{w} / {h}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ntfs", type=Path, required=True)
    parser.add_argument("--mail", type=Path, required=True)
    args = parser.parse_args()
    index = SITE / "index.html"
    html = index.read_text(encoding="utf8")
    css = (SITE / "portfolio.css").read_text(encoding="utf8")
    with tempfile.TemporaryDirectory(prefix="portfolio-media-") as scratch:
        stage = Path(scratch)
        assets = []
        for repo, name, slug in ((args.ntfs, "ntfs", "ntfs-tracer"), (args.mail, "mail", "mail-viewer")):
            video, poster, ratio = encode(repo, name, slug, stage)
            if f"aspect-ratio: {ratio};" not in css:
                raise ValueError(f"Update the portfolio frame to {ratio} before publishing")
            for file in (video, poster):
                path = "media/" + file.name
                html, n = re.subn(re.escape(path) + r'\?v=[\w.-]+', path + "?v=" + digest(file)[:12], html)
                if n != 1:
                    raise ValueError(f"Expected a single reference to {path}, found {n}")
                assets.append(file)
        for file in assets:
            shutil.copyfile(file, SITE / "media" / file.name)
        index.write_text(html, encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
