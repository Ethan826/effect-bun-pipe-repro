# A cancel journaled before a call's invocation id makes every replay fail with 570

With `@restatedev/restate-sdk` 1.18.4 and `restate-server` 1.8.1, a handler
that races a service call against a sleep can fail every replay with error
570 (journal mismatch). It happens when a cancel reaches the journal before
the call's `CallInvocationId` notification, with the raced sleep's
completion between them. The first attempt and every replay then raise the
cancel at different points, and the invocation stays in `ready` until
someone kills it.

## What is here

- `serve.mjs`: a `Parent` service with two handlers, `main` and `control`,
  and a `Child` service whose `slow` handler sleeps 4 s. `main` starts a
  sleep (300 ms by default), sleeps 1 ms, busy-waits 1.5 s on its first
  attempt, then calls `Child/slow` and races the call against the sleep.
  The busy-wait holds the handler so that the cancel and the sleep's
  completion are journaled before the call is issued.
  `control` issues the call before the 1 ms sleep. Both throw once on their
  first attempt to force a replay, as a crash or a transient error would.
  `VARIANT` picks how the call is made. `baseline` shows the failure;
  `b` and `c` are two ways around it that I tested:
  - `baseline`: a plain call, as above;
  - `b`: a one-way send with an idempotency key, awaited through
    `ctx.attach`;
  - `c`: a plain call made with `explicitCancellation`, raced against
    `ctx.cancellation()` (reached through the SDK's `internal` export).
- `drive.mjs`: sends invocations, cancels each one after a delay, waits
  until it completes or has started four attempts, reads its journal from
  `sys_journal`, and kills it if it is stuck. It sends a `control`
  invocation after every three `main` ones.
- `summarize.mjs`: groups the invocations by journal order and prints a
  table. The failing order is the cancel signal, then the raced sleep's
  completion, then the call's invocation id.
- `run.sh`: starts a local server and the services, registers them, runs
  the driver and prints the summary.
- `results/`: the output of the runs reported below.

## Running it

Node 26 and npm. The server package fetches a binary for your platform.

```sh
npm ci
S_MS=600 CANCEL_DELAYS=20,60,100,350 ./run.sh baseline 22 150
S_MS=600 CANCEL_DELAYS=20,60,100,350 ./run.sh b 22 150
S_MS=600 CANCEL_DELAYS=20,60,100,350 ./run.sh c 22 150
```

The arguments are the variant, how many `main` invocations in the failing
order to collect, and a cap on `main` invocations. With a 600 ms sleep and
those cancel delays, all 66 `main` invocations in my three runs were in
the failing order. With the defaults (`S_MS=300`, one 100 ms delay), 30 of
217 were. Each run writes `out-<variant>/` and uses ports 19980 to 19983;
set `PORT_BASE` to move them.

## Results

On a 10-core Apple silicon Mac, macOS 26.5, Node 26.6.0, on the evening of
2026-12-11 (US Eastern). Each row combines two runs of its variant, one with the
default settings and one with the 600 ms settings above, so a row can hold
more than 22 failing-order invocations. The full output of each run is in
`results/`.

| Variant | Invocations in the failing order | Of those, failed with 570 | Other invocations (`main` in another order + `control`) | Of those, failed with 570 |
|---|---|---|---|---|
| `baseline` | 43 | 43, all stuck in `ready` until killed | 187 (129 + 58) | 0 |
| `b` | 28 | 0 | 38 (21 + 17) | 0 |
| `c` | 25 | 0 | 59 (37 + 22) | 0 |

In `b` and `c`, the handler log shows every replay resolving the race and
the following await the same way the first attempt did. A short rerun from this folder on 2026-12-12, with a fresh `npm ci`, gave
the same results for the two variants it covered: in `baseline` all 3
`main` invocations in the failing order hit 570 and stayed stuck, in `c`
all 3 completed, and the one control in each run completed
(`results/rerun-2026-12-12-*.txt`). I did not rerun `b`.

The journal of a stuck invocation, from entry 2. Entry 0 is the input and
entry 1 the raced sleep's command (completion 1); entry 2 is the 1 ms sleep
(completion 2):

```
2 Command: Sleep            (completion 2)
3 Notification: Sleep       (completion 2)
4 Notification: Signal      (cancel)
5 Notification: Sleep       (completion 1)
6 Command: Call
7 Notification: CallInvocationId
8 Command: Sleep
9 Command: SendSignal       (cancel propagated to the callee)
```

On the first attempt the race resolves with the sleep, and the SDK raises
the cancel at the next await. On replay the SDK raises the cancel first and
tries to write `SendSignal` where the journal has `Sleep`.
