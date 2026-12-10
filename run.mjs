// Launches many copies of a repro at once, so the machine is loaded, and
// counts the copies whose fold failed. Usage:
//   bun run.mjs [variant] [rounds] [parallel]
// variants: shipped (effect 4.2.0 as published), no-ftl, sync-jit,
//           cached-len (effect with args.length cached in pipeArguments),
//           switch (effect with 4.1.7's unrolled pipeArguments)
import { availableParallelism } from "node:os"
const variant = process.argv[2] ?? "shipped"
const rounds = Number(process.argv[3] ?? 3)
const parallel = Number(process.argv[4] ?? availableParallelism() * 3)
const script = ["cached-len", "switch"].includes(variant) ? `repro-${variant}.mjs` : "repro.mjs"
const env = { ...process.env }
if (variant === "no-ftl") env.BUN_JSC_useFTLJIT = "0"
if (variant === "sync-jit") env.BUN_JSC_useConcurrentJIT = "0"
let runs = 0, failed = 0
const firsts = []
for (let r = 0; r < rounds; r++) {
  const procs = Array.from({ length: parallel }, () =>
    Bun.spawn([process.execPath, script], { env, stdout: "pipe", stderr: "pipe" }))
  for (const p of procs) {
    const out = await new Response(p.stdout).text()
    await p.exited
    runs++
    const line = out.trim().split("\n").pop() ?? ""
    if (!line.includes('"bad":0')) { failed++; firsts.push(line.slice(0, 160)) }
  }
}
console.log(`${variant}: ${failed} of ${runs} runs failed (bun ${Bun.version}, ${parallel} at a time)`)
for (const f of firsts.slice(0, 3)) console.log("  " + f)
