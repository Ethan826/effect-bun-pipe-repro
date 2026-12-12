#!/bin/bash
# Usage: ./run.sh <scenario> [cleanup-interval]
#   scenario: kill | cancel | none   (scenario A, what the driver does to the parent)
#             retention              (scenario B)
#   cleanup-interval: for retention only, e.g. 2s; sets
#             RESTATE_WORKER__CLEANUP_INTERVAL. Omit it for the server default.
# Ports: PORT_BASE (default 20040) admin, +1 ingress, +2 SDK, +3 server node.
# Needs `npm ci` first. Prints to stdout; the server's state is removed at exit.
set -uo pipefail
scenario=${1:?usage: ./run.sh <kill|cancel|none|retention> [cleanup-interval]}
cleanup_interval=${2:-}
here=$(cd "$(dirname "$0")" && pwd)
server="$here/node_modules/.bin/restate-server"
base=${PORT_BASE:-20040}
p_admin=$base; p_ingress=$((base+1)); p_sdk=$((base+2)); p_node=$((base+3))
work=$(mktemp -d "$here/state.XXXXXX")
export EFFECTS_FILE="$work/effects.txt"; : > "$EFFECTS_FILE"
cleanup() {
  kill "${sdk_pid:-}" "${server_pid:-}" 2>/dev/null; wait 2>/dev/null
  rm -rf "${work:?}"
}
trap cleanup EXIT

if [ -n "$cleanup_interval" ]; then export RESTATE_WORKER__CLEANUP_INTERVAL=$cleanup_interval; fi
SDK_PORT=$p_sdk node "$here/serve.mjs" > "$work/sdk.log" 2>&1 & sdk_pid=$!
(cd "$work" && exec env RESTATE_ADMIN__BIND_ADDRESS=127.0.0.1:$p_admin \
  RESTATE_INGRESS__BIND_ADDRESS=127.0.0.1:$p_ingress \
  "$server" --no-logo --listen-mode tcp --bind-ip 127.0.0.1 --bind-port $p_node) \
  > "$work/server.log" 2>&1 & server_pid=$!
for _ in $(seq 1 80); do curl -fsS "http://127.0.0.1:$p_admin/health" >/dev/null 2>&1 && break; sleep .25; done
curl -fsS -H 'Content-Type: application/json' -d "{\"uri\":\"http://127.0.0.1:$p_sdk\"}" \
  "http://127.0.0.1:$p_admin/deployments" > /dev/null || { echo "register failed"; exit 1; }

echo "== $scenario; $("$server" --version); restate-sdk $(node -p "require('$here/node_modules/@restatedev/restate-sdk/package.json').version"); node $(node --version); $(uname -sr) $(uname -m); started $(date -u +%FT%TZ)"
export ADMIN_PORT=$p_admin INGRESS_PORT=$p_ingress
case $scenario in
  kill|cancel|none) MODE=$scenario node "$here/drive-kill.mjs" ;;
  retention) node "$here/drive-retention.mjs" ;;
  *) echo "unknown scenario $scenario"; exit 2 ;;
esac
