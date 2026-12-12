// One service, one handler. The handler runs one ctx.run closure. The
// closure appends a line to a counter file (outside the journal) and
// returns a string of the requested length. Each attempt also logs a
// start line, so attempts can be counted on the service side too.
import { appendFileSync } from "node:fs";
import { service, serve } from "@restatedev/restate-sdk";

const LOG = process.env.COUNTER_FILE;
const PORT = Number(process.env.SDK_PORT ?? 20022);
const log = (line) => appendFileSync(LOG, line + "\n");

const big = service({
  name: "Big",
  handlers: {
    run: async (ctx, input) => {
      const id = ctx.request().id;
      log(`start ${id}`);
      const result = await ctx.run("effect", () => {
        log(`effect ${id}`);
        return "x".repeat(input.bytes);
      });
      log(`end ${id}`);
      return result.length;
    },
  },
});

serve({ services: [big], port: PORT });
