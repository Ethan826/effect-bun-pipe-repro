// A call raced with a sleep, cancelled before the call's invocation id is
// journaled. Run with Node 22.18 or later (it runs .ts files directly).
import * as restate from "@restatedev/restate-sdk";

const child = restate.service({
  name: "Child",
  handlers: {
    slow: async (ctx: restate.Context) => {
      await ctx.sleep(5_000);
      return "child done";
    },
  },
});

const attempts = new Map<string, number>();

const parent = restate.service({
  name: "Parent",
  handlers: {
    run: async (ctx: restate.Context) => {
      const id = ctx.request().id;
      const attempt = (attempts.get(id) ?? 0) + 1;
      attempts.set(id, attempt);
      console.log(`${id} attempt ${attempt}`);

      const timer = ctx.sleep(300);
      await ctx.sleep(1);
      if (attempt === 1) {
        // Hold the first attempt for 1.5 s, so the cancel (sent at 100 ms)
        // and the timer's completion (300 ms) reach the journal before the
        // call's invocation id.
        const end = Date.now() + 1_500;
        while (Date.now() < end);
      }
      const call = ctx.serviceClient(child).slow();
      const race = await restate.RestatePromise.race([timer, call]).then(
        (v) => `resolved ${v ?? "timer"}`, (e) => `rejected ${e}`);
      console.log(`${id} attempt ${attempt} race: ${race}`);
      const next = await ctx.sleep(50).then(
        () => "resolved", (e) => `rejected ${e}`);
      console.log(`${id} attempt ${attempt} next await: ${next}`);

      // Retry once, as a crash or a transient error would, so the journal
      // is replayed.
      if (attempt === 1) throw new Error("force a retry");
      return "parent done";
    },
  },
});

restate.serve({ services: [parent, child], port: 9080 });
