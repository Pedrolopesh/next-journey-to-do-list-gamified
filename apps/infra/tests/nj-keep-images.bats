#!/usr/bin/env bats

SCRIPT="${BATS_TEST_DIRNAME}/../ansible/roles/app/files/nj-keep-images"

setup() {
  export NJ_CONF_DIR="${BATS_TEST_TMPDIR}/conf" STATE="${BATS_TEST_TMPDIR}/docker"
  mkdir -p "$NJ_CONF_DIR" "$STATE/images" "$STATE/containers" "${BATS_TEST_TMPDIR}/bin"
  # Minimal docker: images and containers are files holding the image id
  cat >"${BATS_TEST_TMPDIR}/bin/docker" <<'STUB'
#!/usr/bin/env bash
case "$1 $2" in
  "image inspect") cat "$STATE/images/${!#}" 2>/dev/null ;;
  "container inspect") cat "$STATE/containers/${!#}" 2>/dev/null ;;
  "create --name") cp "$STATE/images/${!#}" "$STATE/containers/$3" ;;
  "ps -a") ls "$STATE/containers" ;;
  rm\ *) rm "$STATE/containers/$2" ;;
  *) echo "unexpected: $*" >&2; exit 1 ;;
esac
STUB
  chmod +x "${BATS_TEST_TMPDIR}/bin/docker"
  PATH="${BATS_TEST_TMPDIR}/bin:$PATH"
}

release() { printf 'NJ_PORT=1\nNJ_TAG=%s\nNJ_PREV_TAG=%s\n' "$2" "$3" >"$NJ_CONF_DIR/$1.env"; }
image() { echo "id-$1" >"$STATE/images/$1"; }
held() { ls "$STATE/containers" | tr '\n' ' '; }

@test "holds the current and the previous images of both environments" {
  release dev ccc bbb
  release prd bbb aaa
  for ref in nj-api:aaa nj-api:bbb nj-api:ccc nj-api-migrate:ccc; do image "$ref"; done
  run "$SCRIPT"
  [ "$status" -eq 0 ]
  [ "$(held)" = "nj-keep-nj-api-aaa nj-keep-nj-api-bbb nj-keep-nj-api-ccc nj-keep-nj-api-migrate-ccc " ]
}

@test "releases the holder of an image that is no longer current or previous" {
  release prd ccc bbb
  image nj-api:bbb
  image nj-api:ccc
  echo id-nj-api:aaa >"$STATE/containers/nj-keep-nj-api-aaa"
  run "$SCRIPT"
  [ "$status" -eq 0 ]
  [ "$(held)" = "nj-keep-nj-api-bbb nj-keep-nj-api-ccc " ]
}

@test "a rebuilt tag gets a new holder" {
  release prd bbb ""
  image nj-api:bbb
  echo old-id >"$STATE/containers/nj-keep-nj-api-bbb"
  run "$SCRIPT"
  [ "$status" -eq 0 ]
  [ "$(cat "$STATE/containers/nj-keep-nj-api-bbb")" = "id-nj-api:bbb" ]
}

@test "missing images and missing environments are skipped" {
  release prd bbb aaa
  image nj-api:bbb
  run "$SCRIPT"
  [ "$status" -eq 0 ]
  [ "$(held)" = "nj-keep-nj-api-bbb " ]
}

@test "running it twice changes nothing" {
  release prd bbb aaa
  image nj-api:aaa
  image nj-api:bbb
  "$SCRIPT"
  run "$SCRIPT"
  [ "$status" -eq 0 ]
  [ -z "$output" ]
}
