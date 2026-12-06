#!/usr/bin/env bats

COMPOSE="${BATS_TEST_DIRNAME}/../compose/compose.yml"
TASKS="${BATS_TEST_DIRNAME}/../ansible/roles/app/tasks/main.yml"

# Renders the stack and prints one environment variable of the api service
api_env() {
  NJ_ENV=dev NJ_PORT=3000 NJ_TAG=test NJ_SECRETS_DIR="$BATS_TEST_TMPDIR" NJ_MAIL_FROM=test@example.com \
    docker compose -f "$COMPOSE" config --format json | jq -r ".services.api.environment.$1"
}

require_compose() {
  docker compose version >/dev/null 2>&1 || skip "docker compose is not available"
}

@test "the api gets the social sign-in client ids from the host settings" {
  require_compose
  export NJ_GOOGLE_CLIENT_IDS=web.example.com,ios.example.com NJ_APPLE_CLIENT_ID=com.example.app
  [ "$(api_env GOOGLE_CLIENT_IDS)" = "web.example.com,ios.example.com" ]
  [ "$(api_env APPLE_CLIENT_ID)" = "com.example.app" ]
}

@test "social sign-in stays off when the host sets no client ids" {
  require_compose
  unset NJ_GOOGLE_CLIENT_IDS NJ_APPLE_CLIENT_ID
  [ "$(api_env GOOGLE_CLIENT_IDS)" = "" ]
  [ "$(api_env APPLE_CLIENT_ID)" = "" ]
}

@test "the api gets the allowed web origins from the host settings" {
  require_compose
  export NJ_CORS_ORIGINS=https://www.example.com,https://example.com
  [ "$(api_env CORS_ORIGINS)" = "https://www.example.com,https://example.com" ]
}

@test "CORS stays off when the host sets no web origins" {
  require_compose
  unset NJ_CORS_ORIGINS
  [ "$(api_env CORS_ORIGINS)" = "" ]
}

@test "Ansible writes the web origins setting the stack reads" {
  grep -qE "^ +NJ_CORS_ORIGINS='\{\{" "$TASKS"
}

@test "Ansible writes every client id setting the stack reads" {
  names=$(grep -oE '\$\{NJ_[A-Z_]*CLIENT_IDS?' "$COMPOSE" | cut -c3-)
  [ -n "$names" ]
  for name in $names; do
    grep -qE "^ +${name}='\{\{" "$TASKS"
  done
}
