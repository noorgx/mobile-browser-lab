# 3. CI: one job per device, results merged into one grid

Date: 2026-12-15. Status: accepted.

## Context
Eight emulators (six phones, two tablets) need about 16 GB and several cores; a standard GitHub runner has 16 GB
and 4 cores.

## Options
1. **Matrix: one runner per device**, each starting only the feed and its emulator.
2. **One large runner** with all emulators (paid larger runners).

## Decision
Option 1. Jobs run in parallel and fail independently (`fail-fast: false`); each uploads its results and videos;
a report job merges them into the pass/fail grid and the job summary. The APK is built once and shared as an
artifact.

## Consequences
Wall time is one device's run plus emulator boot (about 2 minutes) instead of the sum. Locally the same suite runs
all selected devices in one WebdriverIO process (one capability per container).
