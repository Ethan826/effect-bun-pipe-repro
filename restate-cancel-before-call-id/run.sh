#!/bin/bash
# Runs the loop. Usage: ./run.sh <baseline|b|c> [TARGET] [MAX]
#   TARGET: stop after this many main invocations hit the failing order (default 22)
#   MAX:    stop after this many main invocations in all (default 150)
# Environment: PORT_BASE (default 19980) for admin, then ingress, SDK, server
# node; OUT_TAG names the output directory; S_MS sets the raced sleep and
# CANCEL_DELAYS the cancel delays in ms for main invocations (comma list).
# Needs `npm ci` in this folder first. Output: out-<tag>/.
set -uo pipefail
variant=${1:?usage: ./run.sh <baseline|b|c> [TARGET] [MAX]}
export TARGET=${2:-22} MAX=${3:-150}
here=$(cd "$(dirname "$0")" && pwd)
server="$here/node_modules/.bin/restate-server"
base=${PORT_BASE:-19980}; p_admin=$base; p_ingress=$((base+1)); p_sdk=$((base+2)); p_node=$((base+3))
tag=${OUT_TAG:-$variant}; out="$here/out-$tag"; state="$here/state-$tag"
rm -rf "${state:?}" "${out:?}"; mkdir -p "$state" "$out"; touch "$out/handler.log"
cleanup() { kill "${sdk_pid:-}" "${server_pid:-}" 2>/dev/null; wait 2>/dev/null; rm -rf "${state:?}"; }
trap cleanup EXIT
(cd "$here" && VARIANT=$variant SDK_PORT=$p_sdk HANDLER_LOG="$out/handler.log" exec node "$here/serve.mjs") > "$out/sdk.log" 2>&1 & sdk_pid=$!
(cd "$state" && exec env RESTATE_ADMIN__BIND_ADDRESS=127.0.0.1:$p_admin \
  RESTATE_INGRESS__BIND_ADDRESS=127.0.0.1:$p_ingress \
  "$server" --no-logo --listen-mode tcp --bind-ip 127.0.0.1 --bind-port $p_node) \
  > "$out/server.log" 2>&1 & server_pid=$!
for _ in $(seq 1 80); do curl -fsS http://127.0.0.1:$p_admin/health >/dev/null 2>&1 && break; sleep .25; done
curl -fsS -H 'Content-Type: application/json' -d "{\"uri\":\"http://127.0.0.1:$p_sdk\"}" \
  http://127.0.0.1:$p_admin/deployments > /dev/null || echo "register failed"
echo "variant $variant; S_MS=${S_MS:-300} CANCEL_DELAYS=${CANCEL_DELAYS:-100}; server: $("$server" --version); node $(node --version); started $(date -u +%FT%TZ)"
ADMIN_PORT=$p_admin INGRESS_PORT=$p_ingress OUT="$out" node "$here/drive.mjs"
echo "== summary"; node "$here/summarize.mjs" "$out"
