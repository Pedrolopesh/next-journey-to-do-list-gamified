#!/usr/bin/env bash
# Runs inside the emulator started by the UI tests workflow: installs the app and runs the Maestro flows.
# Separate file because the emulator action runs a multi-line script one line at a time.
set -euo pipefail

apk=(apps/mobile/android/app/build/outputs/apk/release/*.apk)
if [ "${#apk[@]}" -ne 1 ]; then
  echo "Expected exactly one APK, found ${#apk[@]}" >&2
  exit 1
fi
# An empty input means every flow
if [ -z "${UI_FLOW:-}" ]; then unset UI_FLOW; fi
adb install -r "${apk[0]}"
pnpm --filter @nextjourney/mobile test:ui
