// One service, three handlers. Each ctx.run closure appends a line to
// COUNTER_FILE, outside the journal, so the driver can count how many times
// the closure body ran. Each handler attempt appends an "attempt" line too.
//   bigint   the closure returns { amount: 10n }; JSON.stringify throws on it
//   control  the closure returns { amount: 10 }; plain JSON
//   shape    the closure returns a Map, a Date and a class instance; all three
//            serialize without error. The handler logs what ctx.run gave back,
//            then throws once so the next attempt replays the run.
// control also throws once after its run, to show a journaled run is not
// executed again on replay.
import { appendFileSync } from "node:fs";
import { service, serve } from "@restatedev/restate-sdk";

const COUNTER_FILE = process.env.COUNTER_FILE;
const PORT = Number(process.env.SDK_PORT ?? 20002);
const attempts = new Map();
const count = (line) => appendFileSync(COUNTER_FILE, line + "\n");

const opening = (ctx, handler) => {
  const id = ctx.request().id;
  const n = (attempts.get(id) ?? 0) + 1;
  attempts.set(id, n);
  count(`attempt ${handler} ${id} n=${n}`);
  return { id, n };
};

const bigint = async (ctx) => {
  const { id } = opening(ctx, "bigint");
  const value = await ctx.run("effect", () => {
    count(`effect bigint ${id}`);
    return { amount: 10n };
  });
  return String(value.amount);
};

const control = async (ctx) => {
  const { id, n } = opening(ctx, "control");
  const value = await ctx.run("effect", () => {
    count(`effect control ${id}`);
    return { amount: 10 };
  });
  if (n === 1) throw new Error("force one retry so the run is replayed");
  return String(value.amount);
};

class Point {
  constructor(x, y) { this.x = x; this.y = y; }
  sum() { return this.x + this.y; }
}

// Describes a value without relying on JSON.stringify alone, which would
// hide the difference between a Map and an empty object.
const describe = (v) => {
  if (v === null || typeof v !== "object") return `${typeof v}:${JSON.stringify(v)}`;
  const ctor = v.constructor?.name ?? "null-proto";
  return `${ctor}:${JSON.stringify(v)}`;
};
const describeAll = (r) => [
  `map=${describe(r.map)} isMap=${r.map instanceof Map}` +
    ` get(a)=${typeof r.map?.get === "function" ? r.map.get("a") : "no get()"}`,
  `date=${describe(r.date)} isDate=${r.date instanceof Date}`,
  `point=${describe(r.point)} isPoint=${r.point instanceof Point}` +
    ` sum()=${typeof r.point?.sum === "function" ? r.point.sum() : "no sum()"}`,
].join(" | ");

const shape = async (ctx) => {
  const { id, n } = opening(ctx, "shape");
  const value = await ctx.run("effect", () => {
    count(`effect shape ${id}`);
    return {
      map: new Map([["a", 1]]),
      date: new Date("2026-01-02T03:04:05.000Z"),
      point: new Point(1, 2),
    };
  });
  count(`observed shape ${id} n=${n} ${describeAll(value)}`);
  if (n === 1) throw new Error("force one retry so the run is replayed");
  return "done";
};

const repro = service({ name: "Repro", handlers: { bigint, control, shape } });
serve({ services: [repro], port: PORT });
