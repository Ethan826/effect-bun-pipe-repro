// Three services. Every handler run appends a line to EFFECTS_FILE,
// outside the journal, so the driver can count real executions.
import { appendFileSync } from "node:fs";
import * as restate from "@restatedev/restate-sdk";

const FILE = process.env.EFFECTS_FILE;
const note = (line) => appendFileSync(FILE, `${line}\n`);

// Child: records its start, sleeps durably, records its end.
const child = restate.service({
  name: "Child",
  handlers: {
    wait: async (ctx, { tag, ms }) => {
      await ctx.run("start", () => note(`start ${tag}`));
      await ctx.sleep(ms);
      await ctx.run("end", () => note(`end ${tag}`));
      return `done ${tag}`;
    },
  },
});

// Parent: starts one child with a one-way send, then calls a second
// child with a request-response call and waits for it.
const parent = restate.service({
  name: "Parent",
  handlers: {
    start: async (ctx, { tag, ms }) => {
      ctx.serviceSendClient(child).wait({ tag: `${tag}-send`, ms });
      return ctx.serviceClient(child).wait({ tag: `${tag}-call`, ms });
    },
  },
});

// Once: idempotency retention of 3 seconds.
const once = restate.service({
  name: "Once",
  handlers: {
    run: async (ctx, { tag }) => {
      const at = await ctx.run("effect", () => {
        note(`ran ${tag}`);
        return new Date().toISOString();
      });
      return { tag, ranAt: at };
    },
  },
  options: { idempotencyRetention: 3000, journalRetention: 3000 },
});

restate.serve({
  services: [parent, child, once],
  port: Number(process.env.SDK_PORT),
});
