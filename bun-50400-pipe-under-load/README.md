# `pipe` skips its last function on Bun 1.4.5 under load (effect 4.2.0)

With effect 4.2.0 on Bun 1.4.5, `pipeArguments` sometimes stops one
function early while the machine is under heavy CPU load. A
`Match.value(x).pipe(Match.tag(...), Match.orElse(...))` then returns the
matcher instead of a value, and the program fails later with a `TypeError`
or `Schema validation failed`.

Reported as [Effect-TS/effect#11803](https://github.com/Effect-TS/effect/issues/11803)
and [oven-sh/bun#50400](https://github.com/oven-sh/bun/issues/50400).

On 2026-12-12 Bun's maintainers confirmed that the bug is fixed on main. The fault was
in the arguments elimination phase of JavaScriptCore's FTL compiler
(oven-sh/WebKit#1134), and oven-sh/bun#50344 moved Bun to a WebKit build
with the fix, which 1.4.6-canary.1 includes. Run the commands below from this
folder.

## What is here

`repro.mjs` folds 212 recorded event logs in order and prints
`{"folds":212,"bad":0}` when every fold succeeds. It is a bundle of the pure
event fold from [tarlatan](https://github.com/Ethan826/tarlatan) at commit
`6aef944` (`src/domain` and `src/features`, MIT), built with
`bun build --target=bun --external effect`, so effect stays a normal
dependency.

One run on an idle machine almost always passes. In my runs the failure
appeared only with many copies running at once, and it disappeared when I
turned off JavaScriptCore's FTL tier or its concurrent compilation. So
`run.mjs` starts many copies at once to load the machine, and counts the
copies that fail. `setup.mjs` builds two patched copies of effect to
compare against the published one.

## Running it

```sh
bun install
bun setup.mjs                     # builds the two patched copies of effect
bun run.mjs shipped 8 30          # effect 4.2.0 as published
bun run.mjs switch 8 30           # 4.1.7's unrolled pipeArguments
bun run.mjs cached-len 8 30       # the loop with args.length read once
bun run.mjs no-ftl 8 30           # as published, BUN_JSC_useFTLJIT=0
bun run.mjs sync-jit 8 30         # as published, BUN_JSC_useConcurrentJIT=0
```

`run.mjs` takes the variant, the number of rounds, and how many copies to
run at a time. The default is three copies per core.

## Results

I ran these on a 10-core Apple silicon Mac with macOS 26.5, where the load
average stayed between 60 and 120. Bun 1.4.5 was build `1.4.5+a7733435c`.

| Variant | Bun 1.4.5 | Bun 1.4.6-canary.1+fdefac451 |
|---|---|---|
| shipped | 14 of 240, then 19 of 240 | 0 of 240, then 0 of 240 |
| switch | 0 of 240 | 0 of 240 |
| cached-len | 3 of 420 | not run |
| no-ftl | 0 of 180 | not run |
| sync-jit | 0 of 180 | not run |

For the second `shipped` result in each column, I alternated the two Bun
versions round by round, so both ran under the same load.

On Node 26.6.0, 0 of 240 runs failed. I ran 30 copies at a time, eight
rounds of this:

```sh
for i in $(seq 30); do node repro.mjs & done; wait
```
