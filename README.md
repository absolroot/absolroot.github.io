# absolroot.github.io

Portfolio published at <https://absolroot.github.io/>.

## Project updates

The [refresh and deploy workflow](https://github.com/absolroot/absolroot.github.io/actions/workflows/portfolio-pages.yml) checks the public default-branch commits and latest stable releases of Lufelnet, NTFS Tracer, and Mail Evidence. For LeakDex, it checks the public production version endpoint. The displayed LeakDex date is when the workflow first observed that deployment, in Korea Standard Time.

GitHub schedules the check every three hours at minute 17. In Korea Standard Time the slots are 00:17, 03:17, 06:17, 09:17, 12:17, 15:17, 18:17, and 21:17. Jobs may start later than their scheduled slot. The same workflow runs after a push to `main` and can be run manually from the Actions tab.

Only public commit dates and links, release versions and links, and the LeakDex deployment observation are published. The portfolio descriptions, metrics, and recordings are edited in the repository. The workflow leaves a project's last known information available if a source fails, retries transient fetch failures up to twice, and skips deployment on scheduled runs when the snapshot is current. After 30 days without a snapshot write, a successful check refreshes it so the public workflow does not go inactive.

Each Actions run records its identifier, attempt, source outcomes and retry counts, start and end times, and next planned slot. The JSON refresh report is available as an artifact for 14 days. The separate deploy job reports whether GitHub Pages published the new artifact.

To refresh a local copy without deploying, run:

```sh
python scripts/sync_project_updates.py --report ../portfolio-refresh-report.json
```

## Update the Windows app recordings

Use the two product checkouts containing the approved README recordings. With Python 3.11+, FFmpeg and FFprobe on your path, run the following from the portfolio checkout.

```sh
python scripts/refresh_recordings.py --ntfs ../NTFS-Tracer --mail ../Mail-Evidence
```

The script verifies both walkthrough GIFs and their PNG posters against each repository's `docs/media/features/overviews.json`. It preserves the recorded timing, encodes H.264 MP4 and lossless WebP files for the site, and updates the media URLs in `taste/index.html`. Check the videos and reduced-motion posters at `/taste/#ntfs-tracer` and `/taste/#mail-viewer` before pushing.
