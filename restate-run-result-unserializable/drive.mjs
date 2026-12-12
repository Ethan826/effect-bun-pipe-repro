// Sends one invocation to each handler, watches them for WAIT_MS, then kills
// whatever has not finished and prints a summary. Polls sys_invocation every
// POLL_MS and reads the counter file written by serve.mjs.
//
// In server 1.8.1, retry_count and last_failure are filled in only while an
// invocation is in "backing-off"; once it is "ready" again they read null.
// So the driver keeps the last non-null value it saw for each.
import { readFileSync } from "node:fs";

const admin = `http://127.0.0.1:${process.env.ADMIN_PORT}`;
const ingress = `http://127.0.0.1:${process.env.INGRESS_PORT}`;
const COUNTER_FILE = process.env.COUNTER_FILE;
const WAIT_MS = Number(process.env.WAIT_MS ?? 15000);
const POLL_MS = Number(process.env.POLL_MS ?? 200);
const json = { "content-type": "application/json", accept: "application/json" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const query = async (sql) => {
  const res = await fetch(`${admin}/query`, {
    method: "POST", headers: json, body: JSON.stringify({ query: sql }) });
  return (await res.json()).rows;
};
const stateOf = async (id) => (await query(
  `SELECT status, retry_count, next_retry_at, last_failure, last_failure_error_code,
     last_failure_related_command_name, last_failure_related_command_type,
     completion_result, completion_failure
   FROM sys_invocation WHERE id = '${id}'`))[0];
const lines = () => readFileSync(COUNTER_FILE, "utf8").split("\n").filter(Boolean);
const countOf = (kind, id) =>
  lines().filter((l) => l.startsWith(`${kind} `) && l.includes(id)).length;

const handlers = ["bigint", "control", "shape"];
const ids = {};
for (const h of handlers) {
  const res = await fetch(`${ingress}/Repro/${h}/send`,
    { method: "POST", headers: json, body: "null" });
  ids[h] = (await res.json()).invocationId;
  console.log(`sent ${h} ${ids[h]}`);
}

const seen = Object.fromEntries(handlers.map((h) => [h, { maxRetry: null, failure: null }]));
const remember = (h, s) => {
  if (s?.retry_count != null) seen[h].maxRetry = Math.max(seen[h].maxRetry ?? 0, s.retry_count);
  if (s?.last_failure) seen[h].failure = {
    last_failure: s.last_failure, code: s.last_failure_error_code,
    command: `${s.last_failure_related_command_type ?? ""} ${s.last_failure_related_command_name ?? ""}`.trim() };
};

const started = Date.now();
console.log(`\n== timeline, printed when a handler changes`
  + ` (status/retry_count/effects), polled every ${POLL_MS} ms for ${WAIT_MS} ms`);
const last = {};
while (Date.now() - started < WAIT_MS) {
  await sleep(POLL_MS);
  const t = ((Date.now() - started) / 1000).toFixed(1);
  for (const h of handlers) {
    const s = await stateOf(ids[h]);
    remember(h, s);
    const cell = `${s?.status}/${s?.retry_count ?? "-"}/${countOf("effect", ids[h])}`;
    if (cell !== last[h]) console.log(`t=${t} ${h} ${cell}`);
    last[h] = cell;
  }
}

console.log("\n== final state before cleanup");
const finalStatus = {}, killed = {};
for (const h of handlers) {
  const id = ids[h];
  const s = await stateOf(id);
  finalStatus[h] = s?.status;
  const journal = await query(
    `SELECT index, entry_type, name FROM sys_journal WHERE id = '${id}' ORDER BY index`);
  console.log(`-- ${h} ${id}`);
  console.log(`status=${s?.status} completion_result=${s?.completion_result ?? "-"}`);
  console.log(`max retry_count seen=${seen[h].maxRetry ?? "-"}`);
  console.log(`last failure seen=${JSON.stringify(seen[h].failure)}`);
  console.log(`journal: ${journal.map((j) =>
    `${j.index}:${j.entry_type}${j.name ? ":" + j.name : ""}`).join(", ")}`);
  console.log(`attempt lines=${countOf("attempt", id)} effect lines=${countOf("effect", id)}`);
  if (s && s.status !== "completed") {
    killed[h] = (await fetch(`${admin}/invocations/${id}/kill`, { method: "PATCH" })).status;
    console.log(`killed (HTTP ${killed[h]})`);
  }
}

console.log("\n== shape: what ctx.run returned, per attempt");
for (const l of lines().filter((x) => x.startsWith("observed shape"))) console.log(l);

console.log(`\n== summary after ${WAIT_MS} ms`);
console.log("| handler | attempts started | closure runs (effects) | status at end of wait"
  + " | max retry_count seen | killed |");
console.log("|---|---|---|---|---|---|");
for (const h of handlers) {
  console.log(`| ${h} | ${countOf("attempt", ids[h])} | ${countOf("effect", ids[h])}`
    + ` | ${finalStatus[h]} | ${seen[h].maxRetry ?? "-"} | ${killed[h] ? "yes" : "no"} |`);
}
