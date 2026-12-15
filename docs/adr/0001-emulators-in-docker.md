# 1. Android emulators in Docker, one container per version

Date: 2026-12-15. Status: accepted.

## Context
The goal is to test one app across Android 10 to 15 in parallel, the same way on a laptop and in CI, without a paid
device farm.

## Options
1. **docker-android images** (Budtmo): emulator, ADB and Appium in one image per Android version, KVM-accelerated.
2. **Android SDK emulators on the host** (avdmanager): different per machine, hard to run several cleanly.
3. **Cloud device farm** (BrowserStack, Sauce Labs, Firebase Test Lab): real devices, paid per minute.

## Decision
Option 1. Each Android version is a service in `compose.yaml` with its own Appium port; one command starts the lab.
Android 10 to 14 use published images; Android 15 (API 35) is not published, so the lab builds it from
docker-android's own emulator Dockerfile at the same release with `EMULATOR_API_LEVEL=35`.

## Consequences
- Needs KVM: Linux, or Windows with WSL2 (checked: `/dev/kvm` works in Docker Desktop on this machine).
  GitHub's Linux runners have KVM behind a udev rule; the workflow enables it.
- Locally, 2 GB or more per emulator: run a subset with profiles (`--profile android-14`).
- Real-device issues (OEM skins, sensors, real networks) are out of scope; that is what a device farm adds.
