#!/usr/bin/env bats

FILES="${BATS_TEST_DIRNAME}/../ansible/roles/openbao/files"

@test "the routine policy reads only its own secrets" {
  paths=$(grep -oE '^path "[^"]+"' "$FILES/policies/nj-routine.hcl" | cut -d'"' -f2)
  [ "$paths" = "$(printf 'kv/data/nextjourney/routine/*\nkv/metadata/nextjourney/routine/*')" ]
  ! grep -qE 'create|update|delete|sudo' "$FILES/policies/nj-routine.hcl"
}

@test "the vault configuration writes the routine policy and role" {
  grep -qE 'for p in .*nj-routine' "$FILES/nj-openbao-configure"
  grep -qE 'for env in .*routine; do' "$FILES/nj-openbao-configure"
}

@test "the host login script accepts the routine role" {
  grep -q 'routine' "$FILES/nj-openbao-approle"
}

@test "the runbook documents the App credentials stored for the routine" {
  grep -q 'kv/nextjourney/routine/github_app_private_key' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
  grep -q 'kv/nextjourney/routine/github_app_ids' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
}
