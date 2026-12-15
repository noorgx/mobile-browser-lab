# Mobile and Cross-Browser Test Lab in Docker

Showcase project (not client work). One `docker compose` file starts Android emulators (one container per version,
Appium inside), a podcast feed for the app to use, a self-hosted MediaWiki and a Selenium Grid with video. The same
file runs every device as its own GitHub Actions job, and a report turns all results into one pass/fail grid with a
video per test. No cloud device farm.

AntennaPod (built from source) · docker-android · Appium 3 · WebdriverIO · Selenium Grid 4.55 · MediaWiki 1.47 · Docker Compose · GitHub Actions · XCUITest (iOS)

![Pass/fail grid](docs/screenshots/01-report-grid.png)

## Results

| What | Number |
|---|---|
| Android journey | 6 tests (subscribe by RSS to the lab feed, download, queue, play with moving progress, landscape, delete): **6/6 on Android 14 phone and 6/6 on the Pixel C tablet, run in parallel** (41 s and 47 s) |
| Cross-browser | 6 MediaWiki tests (render, search, table, category, sign in and edit with history, phone-width menu): **18/18 on Chrome 159, Firefox 162, Edge 159** in parallel, about 9 s |
| Videos | one mp4 per Android test (Appium screen recording), one per browser session (Selenium recorders) |
| App under test | AntennaPod 3.13.0 built from source in a JDK 21 + Android SDK 36 container: 27 MB free-flavour debug APK |
| CI matrix (run 49628921314) | one job per device: **Android 10, 12, 13, 14 phones and the 14 tablet pass 6/6; Android 11 phone and tablet pass with one known issue** (playback position, below); **Android 15 fails** (the app leaves the foreground at launch on the layered API 35 image; logcat capture added, not yet run) |
| CI web job | MediaWiki suite green on Chrome, Firefox and Edge |

Problems the runs found and fixed: three browsers editing one wiki page at once is a real MediaWiki edit conflict
(each browser now edits its own page); Selenium's recorder misses sessions when a node takes two at once (one
session per node); recorders stop for good when their node restarts (restart policy); a fixed portrait video size
letterboxed tablets (native size now); the lab subnet collided with existing Docker networks; the emulator image has
no `curl` for its health check. CI found two more: a freshly booted emulator sometimes never joins its virtual
Wi-Fi (`wlan0 NO-CARRIER`, the app reports "Failed to connect to /10.77.0.10:80"), so
`scripts/settle-emulator.sh` joins "AndroidWifi" as root until the feed answers, before every run; and software-
rendered CI emulators need longer Appium start-up timeouts than a laptop.

## Screenshots

| | |
|---|---|
| ![Feed](docs/screenshots/03-app-feed-preview.png) **AntennaPod:** the lab's own feed, fetched by the emulator over the compose network | ![Playing](docs/screenshots/04-app-playing.png) **Playback:** downloaded episode playing, player bar and progress |
| ![Tablet](docs/screenshots/08-tablet-add-podcast.png) **Tablet (Pixel C, Android 14):** the wide layout the journey also runs on | ![noVNC](docs/screenshots/05-emulator-novnc.png) **Live device:** every emulator can be watched in a browser (noVNC, ports 6010-6024) |
| ![Grid](docs/screenshots/06-selenium-grid.png) **Selenium Grid 4.55:** Chrome, Firefox, Edge nodes | ![MediaWiki](docs/screenshots/07-mediawiki.png) **MediaWiki 1.47:** installed and seeded headless by a one-shot job |

## How it works

```
apk-builder:  git clone AntennaPod@3.13.0 -> ./gradlew :app:assembleFreeDebug -> apk/antennapod.apk
compose (android profile):
  feed (nginx, 10.77.0.10)   feed.xml + 3 generated tone episodes + the APK
  android-10 ... android-15  docker-android, Appium on :4723 (host 4710-4715), /dev/kvm, healthcheck = booted + Appium up
  android-11-tablet, android-14-tablet (Pixel C)
WebdriverIO (android/): one capability per container, all in parallel
  beforeTest: startRecordingScreen   afterTest: mp4 + screenshot on failure + results/<device>.jsonl
compose (web profile): MariaDB, MediaWiki (+ one-shot install), Selenium Hub, Chrome/Firefox/Edge nodes, one recorder each
report/build.mjs: results/*.jsonl -> report/index.html (tests x devices, links to videos) + summary.md
```

Android 15 (API 35) has no published docker-android image, and its emulator Dockerfile fails outside its own
pipeline (a private build secret, then internal steps), so `docker/android-15.Dockerfile` layers the API 35 system
image on the published Android 14 image and adds 15.0 to its start-up script's version table.

Known issues are listed per device in `android/known-issues.json`: the check is skipped there, the result row says
why, and the grid shows the cell as **known** (amber) with a Known issues section. Current entry: on the API 30
(Android 11) emulator image in CI the playback position stays at 0-2 s on phone and tablet, while it moves on
API 29 and 32-34.

## Run it

```bash
docker build -t lab-apk-builder apk-builder
docker run --rm -v "$PWD/apk:/out" lab-apk-builder                 # AntennaPod from source -> apk/
docker compose --profile android-14 up -d --wait feed android-14     # or --profile android (all, about 16 GB RAM)
docker compose --profile web up -d --wait
cd android && npm ci && DEVICES=android-14:34:phone:localhost:4714 npx wdio run wdio.conf.ts
cd ../web && npm ci && npx wdio run wdio.conf.ts
cd .. && node report/build.mjs artifacts                             # artifacts/report/index.html
```

Needs KVM: Linux, or Windows 11 with WSL2 (Docker Desktop exposes `/dev/kvm`). `android/scripts/inspect.mjs`
prints the element tree of each screen for writing new tests.

## CI

`lab.yml`: build the APK once; one job per Android device on `ubuntu-24.04` with KVM enabled, each starting only the
feed and its emulator; the web job on the grid; a report job merges everything into the grid and the job summary.
`ios.yml`: Wikipedia for iOS built from source on `macos-15`, XCUITest through Appium; manual dispatch only.

## Limits

- Locally only Android 14 (phone and tablet) ran: each emulator image is 8 GB and the development machine's
  system drive had 21 GB free, so the other versions run in CI.
- The iOS suite is written and linted but has not run: macOS runner minutes cost money on a private repository.
- Android 15 is not green yet: the image builds and boots, the APK installs, but the app is not in the foreground
  when the journey starts. The next CI run saves logcat on failure; it has not run because the account's Actions
  spending limit was reached.
- Emulators, not real devices: OEM skins, sensors and real networks are out of scope.

## Todo (needs the owner)

| Needs | For |
|---|---|
| A yes for macOS runner minutes (or a self-hosted Mac) | `ios.yml` |
| Space for the emulator images (about 50 GB), or Docker's disk moved off C: | the full local matrix |

## Cost

| Item | Cost |
|---|---|
| Local lab | free (Docker Desktop, open-source images) |
| CI per run | about 10 Linux runner jobs x 10 minutes; macOS iOS run about 30 minutes at the macOS rate |

## Docs

- Diagrams: [docs/diagrams/architecture.drawio](docs/diagrams/architecture.drawio), 9 pages, PNGs beside it.
- ADRs: [docs/adr](docs/adr) (emulators in Docker, offline targets, one CI job per device, WebdriverIO everywhere,
  iOS on macOS by hand).
