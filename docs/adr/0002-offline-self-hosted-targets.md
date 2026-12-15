# 2. Targets built from source and served inside the lab, no public services

Date: 2026-12-15. Status: accepted.

## Context
Tests that depend on a public server fail when that server is slow, changes or rate-limits, and they put load on
someone else's service.

## Decision
- Android: AntennaPod (GPL-3.0) built from source at tag 3.13.0 in a JDK 21 + SDK 36 container. The journey
  subscribes to a podcast feed the lab serves itself (`feed/`: an RSS file and three generated tone episodes).
  Appium installs the APK from the same server.
- Web: MediaWiki 1.47 with MariaDB, installed headless and seeded with four pages by a one-shot job.
- iOS is the exception: Wikipedia for iOS reads the public Wikipedia API (read-only, a few requests per run).

## Consequences
- The emulator cannot use Docker's DNS from inside the emulated device, so the feed has a fixed address
  (10.77.0.10) on the lab network. 172.30.0.0/16 was already taken on the development machine, which moved the
  lab to 10.77.0.0/24.
- A run needs no internet once images are pulled.
