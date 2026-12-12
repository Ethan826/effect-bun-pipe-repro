// Scenario A. MODE is kill, cancel or none.
// Parent starts Child twice: once with a one-way send, once with a
// request-response call. Both children sleep. While they sleep, the
// driver kills (or cancels, or leaves alone) the parent, waits until
// the children would have finished, and prints every invocation row.
import { ADMIN, INGRESS, effects, query, sleep, stamp, until } from "./common.mjs";

const MODE = process.env.MODE;
const CHILD_MS = 8000;
const tag = `${MODE}-${Date.now().toString(36)}`;

const res = await fetch(`${INGRESS}/Parent/start/send`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ tag, ms: CHILD_MS }),
});
const parentId = (await res.json()).invocationId;
console.log(`${stamp()} parent ${parentId} started (mode ${MODE}, children sleep ${CHILD_MS} ms)`);

const started = (t) => effects().includes(`start ${t}`);
await until(() => started(`${tag}-send`) && started(`${tag}-call`), 15000, "both children to start");
console.log(`${stamp()} both children started`);
await sleep(500);

if (MODE !== "none") {
  const r = await fetch(`${ADMIN}/invocations/${parentId}/${MODE}`, { method: "PATCH" });
  console.log(`${stamp()} PATCH /invocations/${parentId}/${MODE} -> HTTP ${r.status}`);
}

await sleep(CHILD_MS + 4000);

// Which child came from which command: read the parent's journal.
const journal = await query(`SELECT index, entry_type, entry_lite_json FROM sys_journal WHERE id = '${parentId}' ORDER BY index`);
const commandOf = (e) => Object.values(JSON.parse(e.entry_lite_json ?? "{}").Command ?? {})[0] ?? {};
const kindOf = (id) => journal.find((e) => commandOf(e).invocation_id === id)?.entry_type ?? "?";
const cols = "id, target, status, invoked_by_id, pinned_service_protocol_version, completion_result, completion_failure";
const rows = await query(`SELECT ${cols} FROM sys_invocation WHERE id = '${parentId}' OR invoked_by_id = '${parentId}' ORDER BY created_at`);
console.log(`parent journal: ${journal.map((e) => `${e.index}:${e.entry_type}`).join(", ")}`);
for (const r of rows) {
  const who = r.id === parentId ? "parent" : `child via ${kindOf(r.id)}`;
  console.log(`row (${who}) ${JSON.stringify(r)}`);
}
console.log(`effects: ${JSON.stringify(effects().filter((l) => l.includes(tag)))}`);

const outcome = (r) => (r ? `${r.status}/${r.completion_result ?? "-"}/${r.completion_failure ?? "-"}` : "missing");
const childVia = (type) => rows.find((r) => kindOf(r.id) === type);
const ended = (kind) => effects().includes(`end ${tag}-${kind}`);
console.log(`SUMMARY mode=${MODE}`);
console.log(`  parent:                 ${outcome(rows.find((r) => r.id === parentId))}`);
console.log(`  one-way send child:     ${outcome(childVia("Command: OneWayCall"))}; ran to its end: ${ended("send")}`);
console.log(`  request-response child: ${outcome(childVia("Command: Call"))}; ran to its end: ${ended("call")}`);
