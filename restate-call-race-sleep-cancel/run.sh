#!/bin/bash
# Starts restate-server and the service, registers it, and runs the driver
# N times (default 5). Needs `npm ci` first. Ports: 8080, 9070, 9080.
set -uo pipefail
cd "$(dirname "$0")"
state=$(mktemp -d)
node service.ts > service.log 2>&1 & svc=$!
(cd "$state" && exec "$OLDPWD/node_modules/.bin/restate-server" --no-logo \
  --listen-mode tcp --bind-ip 127.0.0.1) > server.log 2>&1 & srv=$!
trap 'kill $svc $srv 2>/dev/null; wait 2>/dev/null; rm -rf "$state"' EXIT
for _ in $(seq 1 80); do
  curl -fsS localhost:9070/health > /dev/null 2>&1 && break; sleep 0.25
done
curl -fsS localhost:9070/deployments -H 'content-type: application/json' \
  -d '{"uri": "http://localhost:9080"}' > /dev/null
for i in $(seq 1 "${1:-5}"); do echo "== run $i"; node drive.ts; done
