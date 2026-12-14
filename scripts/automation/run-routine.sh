#!/usr/bin/env bash
# Starts the security and dependency routine through the launcher of the automation server.
# The launcher (outside this repository) knows how to open the agent session, keep it available
# for remote follow-up and apply the permission lists below. See docs/SECURITY-AUTOMATION.md.
#
#   bash scripts/automation/run-routine.sh                   dry run (default): merges and pushes nothing
#   NJ_ROUTINE_MODE=live bash scripts/automation/run-routine.sh
#
# Environment: NJ_AGENT_LAUNCHER (path of the launcher, required)
#              NJ_ROUTINE_SCOPE (deps by default; review runs only the security code review)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

mode="${NJ_ROUTINE_MODE:-dry-run}"
case "$mode" in dry-run | live) ;; *) echo "NJ_ROUTINE_MODE must be dry-run or live" >&2; exit 2 ;; esac
scope="${NJ_ROUTINE_SCOPE:-deps}"
case "$scope" in deps | review) ;; *) echo "NJ_ROUTINE_SCOPE must be deps or review" >&2; exit 2 ;; esac
launcher="${NJ_AGENT_LAUNCHER:?NJ_AGENT_LAUNCHER must point to the launcher of the automation server}"
case "$launcher" in /*) ;; *) echo "NJ_AGENT_LAUNCHER must be an absolute path" >&2; exit 2 ;; esac
[ -x "$launcher" ] || { echo "The launcher is not executable: $launcher" >&2; exit 2; }

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
sed -e "s/{{MODE}}/$mode/" -e "s/{{SCOPE}}/$scope/" scripts/automation/routine-prompt.md > "$work/prompt.md"

# Permissions for this mode, one entry per line: "allow <rule>" or "deny <rule>"
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  const p = JSON.parse(readFileSync("scripts/automation/permissions.json", "utf8"));
  const live = process.argv[1] === "live";
  const allow = [...p.allowedAlways, ...(live ? p.allowedLiveOnly : [])];
  const deny = [...p.deniedAlways, ...(live ? [] : p.deniedDryRunOnly)];
  for (const rule of allow) console.log("allow " + rule);
  for (const rule of deny) console.log("deny " + rule);
' "$mode" > "$work/permissions.txt"

"$launcher" "$mode" "$work/prompt.md" "$work/permissions.txt"
