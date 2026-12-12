// Sends one invocation per case in CASES ("label:bytes,..."), then for
// WAIT_MS reads sys_invocation and the counter file every 250 ms. Kills
// the invocation if it has not completed by then. Writes one JSON line
// per invocation to $OUT/rows.jsonl and prints a summary line for each.
import { appendFileSync, readFileSync } from "node:fs";

const admin = `http://127.0.0.1:${process.env.ADMIN_PORT}`;
const ingress = `http://127.0.0.1:${process.env.INGRESS_PORT}`;
const OUT = process.env.OUT;
const WAIT_MS = Number(process.env.WAIT_MS ?? 20000);
const CASES = (process.env.CASES ?? "under:65536,over:1572864").split(",")
  .map((c) => { const [label, bytes] = c.split(":"); return { label, bytes: Number(bytes) }; });
const json = { "content-type": "application/json", accept: "application/json" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const query = async (sql) => (await (await fetch(`${admin}/query`, {
  method: "POST", headers: json, body: JSON.stringify({ query: sql }) })).json()).rows;
const lines = () => readFileSync(`${OUT}/counter.txt`, "utf8").split("\n");
const countOf = (kind, id) => lines().filter((l) => l === `${kind} ${id}`).length;

const one = async ({ label, bytes }) => {
  const r = await fetch(`${ingress}/Big/run/send`, {
    method: "POST", headers: json, body: JSON.stringify({ bytes }) });
  const id = (await r.json()).invocationId;
  const started = Date.now();
  const statuses = [];
  let state = null, maxRetry = null, lastFailure = null, lastCode = null;
  while (Date.now() - started < WAIT_MS) {
    await sleep(250);
    state = (await query(`SELECT * FROM sys_invocation WHERE id = '${id}'`))[0];
    if (statuses.at(-1) !== state?.status) statuses.push(state?.status);
    // retry_count and last_failure are only filled while the invoker holds
    // state for the invocation, so keep the latest non-empty values seen.
    if (state?.retry_count != null) maxRetry = Math.max(maxRetry ?? 0, state.retry_count);
    if (state?.last_failure) { lastFailure = state.last_failure; lastCode = state.last_failure_error_code; }
    if (state?.status === "completed") break;
  }
  const journal = await query(`SELECT index, entry_type, name FROM sys_journal WHERE id = '${id}' ORDER BY index`);
  const completed = state?.status === "completed";
  const killHttp = completed ? null
    : (await fetch(`${admin}/invocations/${id}/kill`, { method: "PATCH" })).status;
  const row = {
    label, bytes, id, waitedMs: Date.now() - started, statuses,
    finalStatus: state?.status, completionResult: state?.completion_result ?? null,
    completionFailure: state?.completion_failure ?? null,
    retryCount: maxRetry, lastFailure, lastFailureCode: lastCode,
    attemptsSeen: countOf("start", id), effects: countOf("effect", id),
    ends: countOf("end", id),
    journal: journal.map((j) => `${j.index} ${j.entry_type}${j.name ? " " + j.name : ""}`),
    killHttp, stateRow: state,
  };
  appendFileSync(`${OUT}/rows.jsonl`, JSON.stringify(row) + "\n");
  console.log(`${label} bytes=${bytes} ${id}: effects=${row.effects} attempts=${row.attemptsSeen}`
    + ` retry_count=${row.retryCount} status=${statuses.join(">")}`
    + ` result=${row.completionResult ?? "-"} killed=${killHttp ?? "-"}`);
  console.log(`  last_failure: ${row.lastFailureCode ?? ""} ${row.lastFailure ?? "-"}`);
  console.log(`  completion_failure: ${row.completionFailure ?? "-"}`);
  console.log(`  journal: ${row.journal.join(" | ")}`);
};

for (const c of CASES) await one(c);
