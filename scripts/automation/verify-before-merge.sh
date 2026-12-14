#!/usr/bin/env bash
# Gate for the dependency routine: run it through run-gate.sh on the checked-out branch of a dependency PR,
# so this file always comes from main and not from the PR it judges.
# Exit 0 only when the app and the API still work with the new versions.
# The API e2e tests run in the PR's own CI, which the routine also requires to be green.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# The API tooling reads the variable while generating and building but opens no connection in this gate;
# a placeholder keeps the gate independent of any database (the API e2e tests run in the PR's own CI).
export DATABASE_URL="${DATABASE_URL:-postgresql://gate:gate@127.0.0.1:5432/gate}"

step() { printf '\n== %s\n' "$1"; }
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

step "1/6 The PR changes only dependency files (the gate and the policy cannot be edited by the PR they judge)"
base="${BASE_REF:-origin/main}"
others="$(git diff --name-only "$base"...HEAD | grep -v -E '(^|/)package\.json$|^pnpm-lock\.yaml$|^pnpm-workspace\.yaml$' || true)"
if [ -n "$others" ]; then
  echo "These files are not dependency files, so a person must review the change:"
  echo "$others"
  exit 1
fi
# Inside the dependency files only dependency data may change (no scripts, hooks or build settings)
git show "$base:scripts/automation/check-dependency-files.mjs" \
  | NJ_CHECK_DEPENDENCY_FILES=1 BASE_REF="$base" node --input-type=module -

step "2/6 Known vulnerabilities (fail fast)"
pnpm audit --audit-level=high

step "3/6 Install with the lockfile as is (install scripts run only for the packages listed in allowBuilds)"
pnpm install --frozen-lockfile

step "4/6 Automation tests"
pnpm run test:automation

step "5/6 Lint, types, unit tests and build"
pnpm exec turbo run lint typecheck test build

step "6/6 The app bundles for both platforms (Metro resolves every dependency)"
for platform in ios android; do
  (cd apps/mobile && pnpm exec expo export --platform "$platform" --output-dir "$out/$platform" >/dev/null)
  echo "$platform bundle ok"
done

step "Hygiene"
bash scripts/check-hygiene.sh

echo
echo "OK: the update did not break the build, the tests or the bundles."
