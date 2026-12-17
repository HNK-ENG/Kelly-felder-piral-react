#!/usr/bin/env bash
# Runs the e2e suite against a fresh test backend, then removes it.
#   1. starts FLY's test stack (docker-compose.test.yml),
#   2. starts the BFF's test stack (BFF + a throwaway Redis) in front of it,
#   3. builds the shell and every pilet for production and serves them from
#      one server, the way a static host would (scripts/preview-production.mjs),
#      with /api forwarded to the test BFF,
#   4. runs Playwright (extra arguments are passed on, e.g. ./run.sh smoke),
#   5. always stops the server, deletes the build (dist/e2e) and removes both
#      stacks' containers and volumes.
#
# E2E_PORT (default 5173) sets the port the app is served on.
set -euo pipefail

E2E_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$E2E_DIR/.." && pwd)"
FLY_DIR="${FLY_DIR:-$HOME/FLY}"
BFF_DIR="${BFF_DIR:-$HOME/kelly-felder-bff}"
COMPOSE=(docker compose -f "$FLY_DIR/docker-compose.test.yml")
BFF_COMPOSE=(docker compose -f "$BFF_DIR/docker-compose.test.yml")
API_PORT=8001
BFF_PORT=4001
APP_PORT="${E2E_PORT:-5173}"
BUILD_DIR="dist/e2e"
SERVER_PID=""
BUILT=false

fail() {
  echo "$*" >&2
  exit 1
}

port_in_use() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null ||
    (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null
}

export E2E_API_URL="http://localhost:$API_PORT"
export E2E_BASE_URL="http://localhost:$APP_PORT"

cleanup() {
  local status=$?
  echo "==> Cleaning up"
  [[ -n "$SERVER_PID" ]] && kill "$SERVER_PID" 2>/dev/null || true
  if [[ "$BUILT" == true ]]; then
    rm -rf "${ROOT:?}/$BUILD_DIR"
  fi
  if [[ -d "$E2E_DIR/logs" ]]; then
    "${BFF_COMPOSE[@]}" logs bff >"$E2E_DIR/logs/bff.log" 2>&1 || true
  fi
  "${BFF_COMPOSE[@]}" down -v --remove-orphans >/dev/null 2>&1 || true
  "${COMPOSE[@]}" down -v --remove-orphans >/dev/null 2>&1 || true
  exit "$status"
}

[[ -f "$FLY_DIR/docker-compose.test.yml" ]] ||
  fail "No docker-compose.test.yml in $FLY_DIR (set FLY_DIR)."
[[ -f "$BFF_DIR/docker-compose.test.yml" ]] ||
  fail "No docker-compose.test.yml in $BFF_DIR (set BFF_DIR)."

for port in "$APP_PORT" "$BFF_PORT" "$API_PORT"; do
  if port_in_use "$port"; then
    fail "Port $port is in use. Stop whatever uses it (a preview server, the" \
      "test BFF or a leftover test backend), or set E2E_PORT, and try again."
  fi
done

trap cleanup EXIT INT TERM

echo "==> Starting the test backend (fly-test, :$API_PORT)"
"${COMPOSE[@]}" up -d --build --wait

mkdir -p "$E2E_DIR/logs"

echo "==> Starting the BFF and its Redis (kelly-felder-bff-test, :$BFF_PORT)"
BFF_TEST_PORT="$BFF_PORT" "${BFF_COMPOSE[@]}" up -d --build --wait

echo "==> Building the shell and pilets, then serving them on :$APP_PORT"
BUILT=true
(cd "$ROOT" && PORT="$APP_PORT" BFF_URL="http://localhost:$BFF_PORT" PREVIEW_DIR="$BUILD_DIR" \
  exec node scripts/preview-production.mjs) >"$E2E_DIR/logs/app.log" 2>&1 &
SERVER_PID="$!"

# Building takes a while: wait until the server answers (or has stopped).
for _ in $(seq 1 600); do
  port_in_use "$APP_PORT" && break
  kill -0 "$SERVER_PID" 2>/dev/null || break
  sleep 0.5
done
if ! port_in_use "$APP_PORT"; then
  echo "The app didn't start on port $APP_PORT. Its log (e2e/logs/app.log):" >&2
  cat "$E2E_DIR/logs/app.log" >&2 || true
  exit 1
fi

cd "$E2E_DIR"
[[ -d node_modules ]] || npm install --no-audit --no-fund

if [[ -d "$HOME/.cache/chromium-libs" ]]; then
  export LD_LIBRARY_PATH="$HOME/.cache/chromium-libs${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

echo "==> Running the tests"
npx playwright test "$@"
