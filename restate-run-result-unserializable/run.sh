#!/bin/bash
# Starts restate-server and the service, registers it, runs drive.mjs, and
# cleans up. Usage: ./run.sh [OUT_TAG]
# Environment: PORT_BASE (default 20000) for admin, then ingress, SDK, server
# node; WAIT_MS (default 15000) for how long to watch the invocations.
# Needs `npm ci` in this folder first. Output: out-<tag>/ (server.log, sdk.log,
# counters.txt) and the driver's report on stdout.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
server="$here/node_modules/.bin/restate-server"
base=${PORT_BASE:-20000}; p_admin=$base; p_ingress=$((base+1)); p_sdk=$((base+2)); p_node=$((base+3))
tag=${1:-run}; out="$here/out-$tag"; state="$here/state-$tag"
rm -rf "${state:?}" "${out:?}"; mkdir -p "$state" "$out"; : > "$out/counters.txt"
cleanup() { kill "${sdk_pid:-}" "${server_pid:-}" 2>/dev/null; wait 2>/dev/null; rm -rf "${state:?}"; }
trap cleanup EXIT
(cd "$here" && SDK_PORT=$p_sdk COUNTER_FILE="$out/counters.txt" exec node "$here/serve.mjs") \
  > "$out/sdk.log" 2>&1 & sdk_pid=$!
(cd "$state" && exec env RESTATE_ADMIN__BIND_ADDRESS=127.0.0.1:$p_admin \
  RESTATE_INGRESS__BIND_ADDRESS=127.0.0.1:$p_ingress \
  "$server" --no-logo --listen-mode tcp --bind-ip 127.0.0.1 --bind-port $p_node) \
  > "$out/server.log" 2>&1 & server_pid=$!
for _ in $(seq 1 80); do curl -fsS http://127.0.0.1:$p_admin/health >/dev/null 2>&1 && break; sleep .25; done
curl -fsS -H 'Content-Type: application/json' -d "{\"uri\":\"http://127.0.0.1:$p_sdk\"}" \
  http://127.0.0.1:$p_admin/deployments > /dev/null || echo "register failed"
sdk=$(node -p "require('$here/node_modules/@restatedev/restate-sdk/package.json').version")
echo "sdk $sdk; server: $("$server" --version); node $(node --version); $(uname -sm); started $(date -u +%FT%TZ)"
ADMIN_PORT=$p_admin INGRESS_PORT=$p_ingress COUNTER_FILE="$out/counters.txt" node "$here/drive.mjs"
echo; echo "== sdk.log lines mentioning BigInt (first 3)"
grep -n "BigInt" "$out/sdk.log" | head -3
