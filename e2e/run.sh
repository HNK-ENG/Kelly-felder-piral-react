#!/usr/bin/env bash
set -euo pipefail

E2E_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$E2E_DIR/.." && pwd)"
FLY_DIR="${FLY_DIR:-$HOME/FLY}"
BFF_DIR="${BFF_DIR:-$HOME/kelly-felder-bff}"
COMPOSE=(docker compose -f "$FLY_DIR/docker-compose.test.yml")
BFF_COMPOSE=(docker compose -f "$BFF_DIR/docker-compose.test.yml")
API_PORT=8001
SHELL_PID=""

fail() {
  echo "$*" >&2
  exit 1
}

port_in_use() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null ||
    (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null
}

stop_running_shell() {
  local pid
  for pid in $(ss -ltnpH "sport = :$1" | grep -oP 'pid=\K\d+' | sort -u); do
    if tr '\0' ' ' <"/proc/$pid/cmdline" | grep -qE '(vite preview|piral debug)'; then
      echo "==> Stopping the shell that is running on :$1"
      kill "$pid"
    fi
  done
  for _ in $(seq 1 50); do
    port_in_use "$1" || return 0
    sleep 0.2
  done
  fail "Port $1 is used by something that isn't the shell. Stop it and try again."
}

env_e2e() {
  local key="$1" file="$ROOT/shell/.env.e2e" value
  [[ -f "$file" ]] || fail "Missing shell/.env.e2e."
  value="$(sed -n "s/^[[:space:]]*${key}[[:space:]]*=[[:space:]]*//p" "$file" | tail -n 1 | tr -d '\r')"
  value="${value%"${value##*[![:space:]]}"}"
  value="${value#\"}" && value="${value%\"}"
  [[ -n "$value" ]] || fail "$key is not set in shell/.env.e2e."
  printf '%s' "$value"
}

url_port() {
  [[ "$1" =~ ^https?://[^/:]+:([0-9]+)$ ]] ||
    fail "$1 must be an origin with an explicit port, e.g. http://localhost:4000."
  printf '%s' "${BASH_REMATCH[1]}"
}

VITE_BFF_URL="$(env_e2e VITE_BFF_URL)"
VITE_FEED_SERVICE_URL="$(env_e2e VITE_FEED_SERVICE_URL)"
export VITE_BFF_URL VITE_FEED_SERVICE_URL
BFF_PORT="$(url_port "$VITE_BFF_URL")"
APP_PORT="$(env_e2e SHELL_PORT)"

export E2E_API_URL="http://localhost:$API_PORT"
export E2E_BASE_URL="http://localhost:$APP_PORT"

cleanup() {
  local status=$?
  echo "==> Cleaning up"
  [[ -n "$SHELL_PID" ]] && kill "$SHELL_PID" 2>/dev/null || true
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

if port_in_use "$BFF_PORT"; then
  fail "Port $BFF_PORT is in use. The tests need it for the test BFF. Stop your own" \
    "BFF first: (cd $BFF_DIR && docker compose stop)"
fi
if port_in_use "$API_PORT"; then
  fail "Port $API_PORT is in use. Stop the leftover test backend and try again."
fi

echo "==> Checking that the feed has the pilets' current versions"
node "$E2E_DIR/check-feed.mjs" "$VITE_FEED_SERVICE_URL"

stop_running_shell "$APP_PORT"

trap cleanup EXIT INT TERM

echo "==> Starting the test backend (fly-test, :$API_PORT)"
"${COMPOSE[@]}" up -d --build --wait

mkdir -p "$E2E_DIR/logs"

echo "==> Starting the BFF and its Redis (kelly-felder-bff-test, :$BFF_PORT)"
BFF_TEST_PORT="$BFF_PORT" "${BFF_COMPOSE[@]}" up -d --build --wait

echo "==> Building the shell for production"
(cd "$ROOT/shell" && npx piral build --type release)

echo "==> Starting the shell on :$APP_PORT"
(cd "$ROOT/shell" && exec node_modules/.bin/vite preview --outDir dist/release --port "$APP_PORT" --strictPort) >"$E2E_DIR/logs/shell.log" 2>&1 &
SHELL_PID="$!"

for _ in $(seq 1 150); do
  port_in_use "$APP_PORT" && break
  kill -0 "$SHELL_PID" 2>/dev/null || break
  sleep 0.2
done
if ! port_in_use "$APP_PORT"; then
  echo "The shell didn't start on port $APP_PORT. Its log (e2e/logs/shell.log):" >&2
  cat "$E2E_DIR/logs/shell.log" >&2 || true
  exit 1
fi

cd "$E2E_DIR"
[[ -d node_modules ]] || npm install --no-audit --no-fund

if [[ -d "$HOME/.cache/chromium-libs" ]]; then
  export LD_LIBRARY_PATH="$HOME/.cache/chromium-libs${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

echo "==> Running the tests"
npx playwright test "$@"
