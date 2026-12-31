#!/usr/bin/env bash
# Runs the merge gate from the copy on main, never from the branch under test, so a PR cannot replace the
# checks that judge it. Run it on the checked-out branch of a dependency PR.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
base="${BASE_REF:-origin/main}"
export BASE_REF="$base"
git show "$base:scripts/automation/verify-before-merge.sh" | bash -s
