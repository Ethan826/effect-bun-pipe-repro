// Sends Parent/run, cancels it 100 ms later, waits, then prints the
// journal and the invocation's status. Usage: node drive.ts
const admin = "http://127.0.0.1:9070";
const ingress = "http://127.0.0.1:8080";
const json = { "content-type": "application/json", accept: "application/json" };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const query = async (sql: string) => (await (await fetch(`${admin}/query`, {
  method: "POST", headers: json, body: JSON.stringify({ query: sql }),
})).json()).rows;

const sent = await fetch(`${ingress}/Parent/run/send`, {
  method: "POST", headers: json, body: "null",
});
const { invocationId: id } = await sent.json();
await sleep(100);
await fetch(`${admin}/invocations/${id}/cancel`, { method: "PATCH" });
await sleep(6_000);

const journal = await query(
  `SELECT index, entry_type, name FROM sys_journal WHERE id = '${id}' ORDER BY index`);
for (const e of journal) console.log(e.index, e.entry_type, e.name ?? "");
const [inv] = await query(
  `SELECT status, retry_count, last_failure FROM sys_invocation WHERE id = '${id}'`);
console.log(inv);
