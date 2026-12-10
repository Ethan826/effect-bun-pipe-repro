# A `pipe` that runs one step short on Bun 1.4.5 (effect 4.2.0)

On Bun 1.4.5, effect 4.2.0's `pipeArguments` sometimes stops one function
early under CPU load. A `Match.value(x).pipe(Match.tag(...), Match.orElse(...))`
then returns the matcher instead of a value, and the program fails later
with a `TypeError` or a `Schema validation failed` far from the cause.

`repro.mjs` is a bundle of a pure event fold and 212 recorded event logs,
built with `bun build --target=bun --external effect` from
[tarlatan](https://github.com/Ethan826/tarlatan) at commit `6aef944`
(`src/domain` and `src/features`, MIT). It folds them in order and prints
`{"folds":212,"bad":0}` when every fold succeeds. A single run almost
always passes. The failure needs JavaScriptCore's FTL tier compiling
concurrently while the machine is busy, so `run.mjs` starts many copies at
once.

```sh
bun install
bun setup.mjs                     # builds the two patched copies of effect
bun run.mjs shipped 8 30          # effect 4.2.0 as published
bun run.mjs switch 8 30           # 4.1.7's unrolled pipeArguments
bun run.mjs cached-len 8 30       # the loop with args.length read once
bun run.mjs no-ftl 8 30           # as published, BUN_JSC_useFTLJIT=0
bun run.mjs sync-jit 8 30         # as published, BUN_JSC_useConcurrentJIT=0
```

Arguments: variant, rounds, copies at a time (default three per core).

## Results (Apple silicon, 10 cores, macOS 26.5, load average 60 to 120)

Bun 1.4.5 is `1.4.5+a7733435c`.

| Variant | Bun 1.4.5 | Bun 1.4.6-canary.1+fdefac451 |
|---|---|---|
| shipped | 14 of 240, and 19 of 240 interleaved with canary | 0 of 240, and 0 of 240 interleaved |
| switch | 0 of 240 | 0 of 240 |
| cached-len | 3 of 420 | not run |
| no-ftl | 0 of 180 | not run |
| sync-jit | 0 of 180 | not run |

Node 26.6.0, 30 copies at a time: 0 of 240 failed (`for i in ...; do node repro.mjs & done`).
