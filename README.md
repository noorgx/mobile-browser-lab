# Mobile and Cross-Browser Test Lab in Docker

Showcase project (not client work). One `docker compose` file starts the whole lab; no cloud device farm.

- **Android:** one emulator container per version, Appium inside.
- **Targets:** a podcast feed for the app to use, a self-hosted MediaWiki, a Selenium Grid with video.
- **CI:** the same file runs every device as its own GitHub Actions job.
- **Report:** one pass/fail grid with a video per test.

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

## What testing found

Problems the runs found and fixed:

1. **Three browsers editing one wiki page at once** is a real MediaWiki edit conflict. Each browser now edits its own page.
2. **Selenium's recorder misses sessions** when a node takes two at once. One session per node.
3. **Recorders stop for good** when their node restarts. Restart policy added.
4. **A fixed portrait video size letterboxed tablets.** Native size now.
5. **The lab subnet collided** with existing Docker networks.
6. **The emulator image has no `curl`** for its health check.
7. **CI: a freshly booted emulator sometimes never joins its virtual Wi-Fi** (`wlan0 NO-CARRIER`, the app reports "Failed to connect to /10.77.0.10:80"). `scripts/settle-emulator.sh` joins "AndroidWifi" as root until the feed answers, before every run.
8. **CI: software-rendered emulators** need longer Appium start-up timeouts than a laptop.

## How it works

Stack: AntennaPod (built from source) · docker-android · Appium 3 · WebdriverIO · Selenium Grid 4.55 · MediaWiki 1.47 · Docker Compose · GitHub Actions · XCUITest (iOS)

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

CI:

`lab.yml`: build the APK once; one job per Android device on `ubuntu-24.04` with KVM enabled, each starting only the
feed and its emulator; the web job on the grid; a report job merges everything into the grid and the job summary.
`ios.yml`: Wikipedia for iOS built from source on `macos-15`, XCUITest through Appium; manual dispatch only.

## Screenshots

<!-- gallery:screenshots:start -->
7 screenshots from local runs (showcase, not client data).

<table>
<tr><td width="50%" valign="top"><a href="docs/screenshots/01-report-grid.png"><img src="docs/screenshots/01-report-grid.png" alt="Pass/fail grid: all tests by device, with a video per test"></a><br><sub>Pass/fail grid: all tests by device, with a video per test</sub></td><td width="50%" valign="top"><a href="docs/screenshots/03-app-feed-preview.png"><img src="docs/screenshots/03-app-feed-preview.png" alt="AntennaPod: the lab's own feed, fetched by the emulator over the compose network"></a><br><sub>AntennaPod: the lab's own feed, fetched by the emulator over the compose network</sub></td></tr>
<tr><td width="50%" valign="top"><a href="docs/screenshots/04-app-playing.png"><img src="docs/screenshots/04-app-playing.png" alt="Playback: downloaded episode playing, player bar and progress"></a><br><sub>Playback: downloaded episode playing, player bar and progress</sub></td><td width="50%" valign="top"><a href="docs/screenshots/05-emulator-novnc.png"><img src="docs/screenshots/05-emulator-novnc.png" alt="Live device: every emulator can be watched in a browser (noVNC, ports 6010-6024)"></a><br><sub>Live device: every emulator can be watched in a browser (noVNC, ports 6010-6024)</sub></td></tr>
<tr><td width="50%" valign="top"><a href="docs/screenshots/06-selenium-grid.png"><img src="docs/screenshots/06-selenium-grid.png" alt="Selenium Grid 4.55: Chrome, Firefox, Edge nodes"></a><br><sub>Selenium Grid 4.55: Chrome, Firefox, Edge nodes</sub></td><td width="50%" valign="top"><a href="docs/screenshots/07-mediawiki.png"><img src="docs/screenshots/07-mediawiki.png" alt="MediaWiki 1.47: installed and seeded headless by a one-shot job"></a><br><sub>MediaWiki 1.47: installed and seeded headless by a one-shot job</sub></td></tr>
<tr><td width="50%" valign="top"><a href="docs/screenshots/08-tablet-add-podcast.png"><img src="docs/screenshots/08-tablet-add-podcast.png" alt="Tablet (Pixel C, Android 14): the wide layout the journey also runs on"></a><br><sub>Tablet (Pixel C, Android 14): the wide layout the journey also runs on</sub></td></tr>
</table>
<!-- gallery:screenshots:end -->

## Architecture

<!-- gallery:architecture:start -->
Nine draw.io diagrams; source in `docs/diagrams/architecture.drawio`. Click for full size.

<table>
<tr><td width="33%" valign="top"><a href="docs/diagrams/1-context.png"><img src="docs/diagrams/1-context.png" alt="1. System context"></a><br><sub>1. System context</sub></td><td width="33%" valign="top"><a href="docs/diagrams/2-containers.png"><img src="docs/diagrams/2-containers.png" alt="2. Containers"></a><br><sub>2. Containers</sub></td><td width="33%" valign="top"><a href="docs/diagrams/3-deployment.png"><img src="docs/diagrams/3-deployment.png" alt="3. Deployment (CI)"></a><br><sub>3. Deployment (CI)</sub></td></tr>
<tr><td width="33%" valign="top"><a href="docs/diagrams/4-data-flow.png"><img src="docs/diagrams/4-data-flow.png" alt="4. Data flow"></a><br><sub>4. Data flow</sub></td><td width="33%" valign="top"><a href="docs/diagrams/5-sequence.png"><img src="docs/diagrams/5-sequence.png" alt="5. Sequence"></a><br><sub>5. Sequence</sub></td><td width="33%" valign="top"><a href="docs/diagrams/6-use-cases.png"><img src="docs/diagrams/6-use-cases.png" alt="6. Use cases"></a><br><sub>6. Use cases</sub></td></tr>
<tr><td width="33%" valign="top"><a href="docs/diagrams/7-modules.png"><img src="docs/diagrams/7-modules.png" alt="7. Modules"></a><br><sub>7. Modules</sub></td><td width="33%" valign="top"><a href="docs/diagrams/8-data-model.png"><img src="docs/diagrams/8-data-model.png" alt="8. Results model"></a><br><sub>8. Results model</sub></td><td width="33%" valign="top"><a href="docs/diagrams/9-state-machines.png"><img src="docs/diagrams/9-state-machines.png" alt="9. State machines"></a><br><sub>9. State machines</sub></td></tr>
</table>
<!-- gallery:architecture:end -->


| | |
|---|---|
| ![Feed](docs/screenshots/03-app-feed-preview.png) **AntennaPod:** the lab's own feed, fetched by the emulator over the compose network | ![Playing](docs/screenshots/04-app-playing.png) **Playback:** downloaded episode playing, player bar and progress |
| ![Tablet](docs/screenshots/08-tablet-add-podcast.png) **Tablet (Pixel C, Android 14):** the wide layout the journey also runs on | ![noVNC](docs/screenshots/05-emulator-novnc.png) **Live device:** every emulator can be watched in a browser (noVNC, ports 6010-6024) |
| ![Grid](docs/screenshots/06-selenium-grid.png) **Selenium Grid 4.55:** Chrome, Firefox, Edge nodes | ![MediaWiki](docs/screenshots/07-mediawiki.png) **MediaWiki 1.47:** installed and seeded headless by a one-shot job |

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

## Cloud version

No cloud deployment: the lab runs locally and in GitHub Actions. Cost:

| Item | Cost |
|---|---|
| Local lab | free (Docker Desktop, open-source images) |
| CI per run | about 10 Linux runner jobs x 10 minutes; macOS iOS run about 30 minutes at the macOS rate |

## Decisions

<!-- gallery:decisions:start -->
- [1. Android emulators in Docker, one container per version](docs/adr/0001-emulators-in-docker.md)
- [2. Targets built from source and served inside the lab, no public services](docs/adr/0002-offline-self-hosted-targets.md)
- [3. CI: one job per device, results merged into one grid](docs/adr/0003-one-job-per-device-in-ci.md)
- [4. WebdriverIO for Android, iOS and web](docs/adr/0004-webdriverio-everywhere.md)
- [5. iOS on a macOS runner, started by hand](docs/adr/0005-ios-on-macos-manual.md)
<!-- gallery:decisions:end -->

## Limits

- Locally only Android 14 (phone and tablet) ran: each emulator image is 8 GB and the development machine's
  system drive had 21 GB free, so the other versions run in CI.
- The iOS suite is written and linted but has not run: macOS runner minutes cost money on a private repository.
- Android 15 is not green yet: the image builds and boots, the APK installs, but the app is not in the foreground
  when the journey starts. The next CI run saves logcat on failure; it has not run because the account's Actions
  spending limit was reached.
- Emulators, not real devices: OEM skins, sensors and real networks are out of scope.

### Todo (needs the owner)

| Needs | For |
|---|---|
| A yes for macOS runner minutes (or a self-hosted Mac) | `ios.yml` |
| Space for the emulator images (about 50 GB), or Docker's disk moved off C: | the full local matrix |
