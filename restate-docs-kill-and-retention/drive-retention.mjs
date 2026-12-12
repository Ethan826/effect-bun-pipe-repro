// Scenario B. Once has an idempotency retention of 3 s.
// Call it with an idempotency key, then reissue the same request
// (same key) twice after the retention has passed. The effects file
// shows whether the handler ran again.
import { ADMIN, INGRESS, effects, query, sleep, stamp } from "./common.mjs";

const tag = `once-${Date.now().toString(36)}`;
const key = `key-${tag}`;
const REISSUE_AFTER_MS = [8000, 20000];

const call = async () => {
  const res = await fetch(`${INGRESS}/Once/run`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": key },
    body: JSON.stringify({ tag }),
  });
  return { status: res.status, id: res.headers.get("x-restate-id"), body: await res.text() };
};
const runs = () => effects().filter((l) => l === `ran ${tag}`).length;

const svc = await (await fetch(`${ADMIN}/services/Once`)).json();
console.log(`service Once: idempotency_retention ${svc.idempotency_retention}, journal_retention ${svc.journal_retention}`);
console.log(`cleanup interval: ${process.env.RESTATE_WORKER__CLEANUP_INTERVAL ?? "server default"}`);

const first = await call();
const doneAt = Date.now();
console.log(`${stamp()} first call: HTTP ${first.status} ${first.body} id ${first.id}; handler runs so far ${runs()}`);

const results = [];
for (const ms of REISSUE_AFTER_MS) {
  await sleep(doneAt + ms - Date.now());
  const before = runs();
  const r = await call();
  const ranAgain = runs() > before;
  console.log(`${stamp()} reissue ${ms / 1000} s after the first completed: HTTP ${r.status} ${r.body} id ${r.id}; handler ran again: ${ranAgain}`);
  results.push(ranAgain);
}
const rows = await query(`SELECT id, status, idempotency_key, completed_at, completion_retention FROM sys_invocation WHERE idempotency_key = '${key}'`).catch(async () =>
  query(`SELECT id, status, idempotency_key, completed_at FROM sys_invocation WHERE idempotency_key = '${key}'`));
for (const r of rows) console.log(`row ${JSON.stringify(r)}`);
console.log(`SUMMARY cleanup=${process.env.RESTATE_WORKER__CLEANUP_INTERVAL ?? "default"} retention=3s handler runs ${runs()}; reissue at +8 s ran again: ${results[0]}; at +20 s ran again: ${results[1]}`);
