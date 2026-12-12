// Small helpers shared by the two drivers.
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

export const ADMIN = `http://127.0.0.1:${process.env.ADMIN_PORT}`;
export const INGRESS = `http://127.0.0.1:${process.env.INGRESS_PORT}`;
export { sleep };

export const effects = () => {
  try {
    return readFileSync(process.env.EFFECTS_FILE, "utf8").split("\n").filter(Boolean);
  } catch {
    return [];
  }
};

export const query = async (sql) => {
  const res = await fetch(`${ADMIN}/query`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  return (await res.json()).rows;
};

export const until = async (check, ms, what) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await check();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(100);
  }
};

export const stamp = () => new Date().toISOString();
