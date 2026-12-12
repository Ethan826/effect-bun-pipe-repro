#!/bin/bash
# Starts a local restate-server and the service, registers it, runs the
# driver, then stops both and removes the server's state directory.
# Usage: ./run.sh [TAG]
# Environment:
#   PORT_BASE  admin port; ingress, SDK and node ports follow (default 20020)
#   LIMIT      worker.invoker.message-size-limit, e.g. 1MiB. Unset: the
#              server default.
#   CASES      label:bytes pairs, comma separated (see drive.mjs)
#   WAIT_MS    how long to watch each invocation (default 20000)
# Needs `npm ci` in this folder first. Output: out-<TAG>/.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tag=${1:-run}
server="$here/node_modules/.bin/restate-server"
base=${PORT_BASE:-20020}
p_admin=$base; p_ingress=$((base+1)); p_sdk=$((base+2)); p_node=$((base+3))
out="$here/out-$tag"; state="$here/state-$tag"
rm -rf "${state:?}" "${out:?}"; mkdir -p "$state" "$out"; touch "$out/counter.txt"
cleanup() {
  kill "${sdk_pid:-}" "${server_pid:-}" 2>/dev/null; wait 2>/dev/null
  rm -rf "${state:?}"
}
trap cleanup EXIT
limit_env=()
[ -n "${LIMIT:-}" ] && limit_env=(RESTATE_WORKER__INVOKER__MESSAGE_SIZE_LIMIT="$LIMIT")
(cd "$here" && SDK_PORT=$p_sdk COUNTER_FILE="$out/counter.txt" \
  exec node "$here/serve.mjs") > "$out/sdk.log" 2>&1 & sdk_pid=$!
(cd "$state" && exec env ${limit_env[@]+"${limit_env[@]}"} \
  RESTATE_ADMIN__BIND_ADDRESS=127.0.0.1:$p_admin \
  RESTATE_INGRESS__BIND_ADDRESS=127.0.0.1:$p_ingress \
  "$server" --no-logo --listen-mode tcp --bind-ip 127.0.0.1 \
  --bind-port $p_node) > "$out/server.log" 2>&1 & server_pid=$!
for _ in $(seq 1 80); do
  curl -fsS http://127.0.0.1:$p_admin/health >/dev/null 2>&1 && break; sleep .25
done
curl -fsS -H 'Content-Type: application/json' \
  -d "{\"uri\":\"http://127.0.0.1:$p_sdk\"}" \
  http://127.0.0.1:$p_admin/deployments > /dev/null || echo "register failed"
echo "server: $("$server" --version); sdk: $(node -p 'require("./node_modules/@restatedev/restate-sdk/package.json").version'); node $(node --version); $(uname -sr); limit: ${LIMIT:-default}; started $(date -u +%FT%TZ)"
ADMIN_PORT=$p_admin INGRESS_PORT=$p_ingress OUT="$out" node "$here/drive.mjs"
echo "== counter file (sorted, counted)"; sort "$out/counter.txt" | uniq -c
