#!/usr/bin/env bash
# Clones AntennaPod at a pinned release and builds the free debug APK into /out.
set -euo pipefail
TAG="${ANTENNAPOD_TAG:-3.13.0}"
[ -d AntennaPod ] || git clone --depth 1 --branch "$TAG" https://github.com/AntennaPod/AntennaPod.git
cd AntennaPod
./gradlew --no-daemon -q :app:assembleFreeDebug
cp app/build/outputs/apk/free/debug/*.apk /out/antennapod-${TAG}-free-debug.apk
cp /out/antennapod-${TAG}-free-debug.apk /out/antennapod.apk   # the name the tests fetch
ls -l /out
