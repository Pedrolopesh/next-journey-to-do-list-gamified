#!/usr/bin/env bash
# Runs inside the emulator started by the UI tests workflow: installs the app and runs the Maestro flows.
# Separate file because the emulator action runs a multi-line script one line at a time.
set -euo pipefail

apk=(apps/mobile/android/app/build/outputs/apk/debug/*.apk)
if [ "${#apk[@]}" -ne 1 ]; then
  echo "Expected exactly one APK, found ${#apk[@]}" >&2
  exit 1
fi

# When a flow fails, keeps what the device showed and logged, to find out why the app did not get where the flow expected
diag="${RUNNER_TEMP:-/tmp}/ui-diagnostics"
mkdir -p "$diag"
collect() {
  adb exec-out screencap -p > "$diag/screen.png" 2>/dev/null || true
  adb logcat -d -t 3000 > "$diag/logcat.txt" 2>/dev/null || true
  adb shell dumpsys activity activities 2> /dev/null | grep -E "mResumedActivity|topResumedActivity" > "$diag/activity.txt" || true
}
trap collect EXIT

# An empty input means every flow
if [ -z "${UI_FLOW:-}" ]; then unset UI_FLOW; fi
adb install -r "${apk[0]}"
# The development build loads its JavaScript from Metro, reached through the host loopback
adb reverse tcp:8081 tcp:8081
adb shell am start -a android.intent.action.VIEW -d "nextjourney://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081" > /dev/null
sleep 20
pnpm --filter @nextjourney/mobile test:ui
