# ctx.run repeats its closure when the result cannot be serialized

With `@restatedev/restate-sdk` 1.18.4 and `restate-server` 1.8.1, a
`ctx.run` closure whose return value makes `JSON.stringify` throw (here, an
object with a BigInt in it) runs again on every retry. The SDK never proposes
a run completion, so the SDK runs the closure again from the start on each new attempt. Any side
effect inside the closure repeats once per attempt.

A closure that returns a `Map`, a `Date` or a class instance does not fail.
The handler gets back `{}`, an ISO string and a plain object instead. It
gets these converted values on the first attempt as well as on replay.

## Versions

- `@restatedev/restate-sdk` 1.18.4 (`@restatedev/restate-sdk-core` 1.18.4)
- `@restatedev/restate-server` 1.8.1 (`restate-server-darwin-arm64` binary)
- Node v26.6.0, npm 11.18.0
- macOS 26.5 (Darwin 25.5.0), arm64

## What is here

- `serve.mjs`: one service, `Repro`, with three handlers. Every `ctx.run`
  closure appends an `effect` line to a counter file, outside the journal.
  Each handler appends an `attempt` line at the start of every attempt.
  - `bigint`: the closure returns `{ amount: 10n }`.
  - `control`: the closure returns `{ amount: 10 }`. The handler then throws
    once, on its first attempt, so the SDK replays the run on the second
    attempt.
  - `shape`: the closure returns
    `{ map: new Map([["a", 1]]), date: new Date(...), point: new Point(1, 2) }`.
    The handler logs what `ctx.run` gave back, then throws once on its first
    attempt, so the SDK replays the run on the second attempt and the handler
    logs again.
- `drive.mjs`: sends one invocation to each handler. For 15 s it polls
  `sys_invocation` every 200 ms and reads the counter file. Then it prints
  each invocation's journal (`sys_journal`), kills any invocation that has
  not completed, and prints a summary.
- `run.sh`: starts the service and `restate-server` (from
  `node_modules/.bin`), registers the deployment, runs the driver, and removes the server's state
  directory on exit.
- `results/`: the output of each reported run, which I copied from its `out-<arg>/`
  folder: the console output (`run-N.txt`), the counter file
  (`run-N-counters.txt`) and the SDK log (`run-N-sdk.log`).

## Running it

```sh
npm ci
./run.sh 1
```

The script writes its output to `out-<arg>/` and uses
four ports from `PORT_BASE` (default 20000) up: admin, ingress, the
service, and the server's node port. `WAIT_MS`
changes the 15 s watch period.

## Results

Three runs with the 15 s wait and one with a 60 s wait, on 2026-12-12.

| Run | `bigint` attempts | `bigint` closure runs | `bigint` status at end | `control` attempts / closure runs / status | `shape` attempts / closure runs / status |
|---|---|---|---|---|---|
| 1 (15 s) | 5 | 5 | `ready`, then killed | 2 / 1 / `completed` | 2 / 1 / `completed` |
| 2 (15 s) | 5 | 5 | `ready`, then killed | 2 / 1 / `completed` | 2 / 1 / `completed` |
| 3 (15 s) | 5 | 5 | `ready`, then killed | 2 / 1 / `completed` | 2 / 1 / `completed` |
| 60 s | 7 | 7 | `ready`, then killed | 2 / 1 / `completed` | 2 / 1 / `completed` |

For `bigint`, the attempts
started at these times, in seconds after the first one, taken from the
`Starting invocation` and `Replaying invocation` lines in the SDK log:

| Run | Attempt start times (s) |
|---|---|
| 1 | 0.00, 0.64, 1.85, 4.41, 9.41 |
| 2 | 0.00, 0.54, 1.69, 4.10, 9.12 |
| 3 | 0.00, 0.63, 1.65, 4.79, 9.79 |
| 60 s | 0.00, 0.62, 1.68, 5.03, 10.01, 20.00, 37.03 |

I did not wait long enough to see where the retries stop.

The journal of each `bigint` invocation had only two entries when it was
killed:

```
0: Command: Input
1: Command: Run (effect)
```

There is no `Notification: Run`. The `control` and `shape` journals have
`Command: Input`, `Command: Run`, `Notification: Run`, `Command: Output`.

`last_failure` for `bigint`, as read from `sys_invocation` (error code
`RT0007`; I shortened the stack paths):

```
[500 Internal] Do not know how to serialize a BigInt
TypeError: Do not know how to serialize a BigInt
    at JSON.stringify (<anonymous>)
    at JsonSerde.serialize (.../@restatedev/restate-sdk-core/dist/serde_api.js:72:41)
    at doRun (.../@restatedev/restate-sdk/dist/context_impl.js:286:37)
```

`sys_invocation` showed values for `retry_count` and `last_failure` only while the
invocation was in `backing-off`. Between later attempts `sys_invocation` showed `ready`
with both columns null. The highest `retry_count` I saw was 2, so the
attempt counts above come from the counter file and not from
`retry_count`.

The `shape` handler logged the same thing on both attempts, in all four
runs:

```
map=Object:{} isMap=false get(a)=no get()
date=string:"2026-01-02T03:04:05.000Z" isDate=false
point=Object:{"x":1,"y":2} isPoint=false sum()=no sum()
```

The `Map` comes back as `{}` without its entry, the `Date` comes back as
a string, and the class instance comes back without its prototype.

## SDK source

In the installed `node_modules/@restatedev/restate-sdk/dist/context_impl.js`
(1.18.4), `run()` starts at line 235. Inside `doRun`, the closure runs in its
own `try` (lines 257 to 263). A second `try`, from line 265 to line 293,
contains both the `propose_run_completion_failure*` calls and the success
path:

```js
286						const serializedRes = serde$1.serialize(res);
287						const encodedRes = this.journalValueCodec.encode(serializedRes);
288						this.coreVm.propose_run_completion_success(handle, encodedRes);
289					}
290				} catch (e) {
291					this.abortAttempt(e);
292					return pendingPromise();
```

`abortAttempt` (line 407) rejects the invocation's end promise. The default
serde is `serde.json` (line 67), whose `serialize` calls `JSON.stringify`
(`restate-sdk-core/dist/serde_api.js`, line 72). The same code is in
`context_impl.cjs` at lines 288 to 293.

I think, from these lines, that when
`serde.serialize` throws at line 286, the catch at line 290 aborts the
attempt before `propose_run_completion_success` runs. The closure has
already run, but the SDK never proposes its completion, so the next attempt
runs it again.
If the error went through the `propose_run_completion_failure*` calls just
above instead, I would expect the repeats to stop. I have not tried that change.

For the `shape` case, the promise returned by `run()` resolves through
`completeUsing(..., SuccessWithSerde(serde$1, this.journalValueCodec), ...)`
(lines 298 to 301). My guess is that the handler always gets the value
decoded from the journaled bytes, never the object the closure returned.
Decoding from the journal on every attempt would explain why the first
attempt and the replay log the same value.
