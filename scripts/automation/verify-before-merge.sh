#!/usr/bin/env bash
# Gate for the dependency routine: run it on the checked-out branch of a dependency PR.
# Exit 0 only when the app and the API still work with the new versions.
# The API e2e tests run in the PR's own CI, which the routine also requires to be green.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

step() { printf '\n== %s\n' "$1"; }
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

step "1/5 Install with the lockfile as is"
pnpm install --frozen-lockfile

step "2/5 Automation tests"
node --test "scripts/automation/*.test.mjs"

step "3/5 Lint, types, unit tests and build"
pnpm exec turbo run lint typecheck test build

step "4/5 The app bundles for both platforms (Metro resolves every dependency)"
for platform in ios android; do
  (cd apps/mobile && pnpm exec expo export --platform "$platform" --output-dir "$out/$platform" >/dev/null)
  echo "$platform bundle ok"
done

step "5/5 Hygiene and dependency audit"
bash scripts/check-hygiene.sh
pnpm audit --audit-level=high

echo
echo "OK: the update did not break the build, the tests or the bundles."
