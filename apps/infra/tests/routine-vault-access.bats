#!/usr/bin/env bats

FILES="${BATS_TEST_DIRNAME}/../ansible/roles/openbao/files"

@test "the routine policy reads only its own secrets" {
  paths=$(grep -oE '^path "[^"]+"' "$FILES/policies/nj-routine.hcl" | cut -d'"' -f2)
  [ "$paths" = "$(printf 'kv/data/nextjourney/routine/*\nkv/metadata/nextjourney/routine/*')" ]
  ! grep -qE 'create|update|delete|sudo' "$FILES/policies/nj-routine.hcl"
}

@test "the vault configuration writes the routine policy and role" {
  grep -qE 'for p in .*nj-routine' "$FILES/nj-openbao-configure"
  grep -qE 'for env in .*routine[ ;]' "$FILES/nj-openbao-configure"
}

@test "the host login script accepts the routine role" {
  grep -q 'routine' "$FILES/nj-openbao-approle"
}

@test "the runbook documents the App credentials stored for the routine" {
  grep -q 'kv/nextjourney/routine/github_app_private_key' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
  grep -q 'kv/nextjourney/routine/github_app_ids' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
}

@test "each agent policy reads only its own credential path" {
  for r in dev qa; do
    paths=$(grep -oE '^path "[^"]+"' "$FILES/policies/nj-agent-$r.hcl" | cut -d'"' -f2)
    [ "$paths" = "$(printf 'kv/data/nextjourney/agents/%s/*\nkv/metadata/nextjourney/agents/%s/*' $r $r)" ]
    ! grep -qE 'create|update|delete|sudo' "$FILES/policies/nj-agent-$r.hcl"
  done
}

@test "the vault configuration writes the agent policies and roles" {
  grep -qE 'for p in .*nj-agent-dev nj-agent-qa' "$FILES/nj-openbao-configure"
  grep -qE 'for env in .*agent-dev agent-qa; do' "$FILES/nj-openbao-configure"
  grep -q 'agent-dev|agent-qa' "$FILES/nj-openbao-approle"
}

@test "the runbook documents the agent credentials and the alert webhook" {
  grep -q 'kv/nextjourney/agents/dev/github_app_private_key' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
  grep -q 'kv/nextjourney/routine/discord_webhook' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
}

@test "the runbook checks the agent isolation through the AppRole login" {
  grep -q 'auth/approle/login' "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
  grep -q "jq -e '.data.data" "${BATS_TEST_DIRNAME}/../runbooks/secrets.md"
}
