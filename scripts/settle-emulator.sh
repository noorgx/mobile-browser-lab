#!/usr/bin/env bash
# Makes a just-booted emulator ready for the journey: package manager up, the device on its virtual Wi-Fi with the
# lab feed reachable, animations off. Recent emulator images sometimes boot without joining "AndroidWifi" (wlan0
# NO-CARRIER), and the app then cannot reach the feed. Usage: scripts/settle-emulator.sh <compose service>
set -euo pipefail
svc="$1"
docker compose exec -T "$svc" bash -c '
  adb wait-for-device
  for i in $(seq 1 60); do adb shell pm list packages >/dev/null 2>&1 && break; sleep 2; done
  adb root >/dev/null 2>&1 || true; sleep 2; adb wait-for-device
  for i in $(seq 1 20); do
    adb shell ping -c1 -W2 10.77.0.10 >/dev/null 2>&1 && { echo "network ok after $i check(s)"; break; }
    adb shell cmd wifi connect-network AndroidWifi open >/dev/null 2>&1 || true
    sleep 3
  done
  adb shell ping -c1 -W2 10.77.0.10 >/dev/null 2>&1 || { echo "device cannot reach the feed"; exit 1; }
  for s in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $s 0; done
  # Slow CI emulators raise "System UI isn'"'"'t responding" over the app: Android'"'"'s setting for automated runs hides them.
  adb shell settings put global hide_error_dialogs 1
  adb shell input keyevent 82'
