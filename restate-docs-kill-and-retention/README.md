# Restate: two places where the docs and the server differ

Two small reproductions. Each one starts a local `restate-server` from
`node_modules`, registers a Node service, drives it over HTTP, prints the
results, and deletes the server's state when the run ends.

## Versions

- `@restatedev/restate-sdk` 1.18.4
- `@restatedev/restate-server` 1.8.1 (darwin-arm64 binary, commit `20efb1b`)
- Node v26.6.0
- macOS 26.5 (Darwin 25.5.0, arm64)
- The invocations ran on service protocol version 7
  (`pinned_service_protocol_version` in `sys_invocation`).

## Running

```
npm ci
./run.sh kill            # A: kill the parent
./run.sh cancel          # A: cancel the parent (control)
./run.sh none            # A: leave the parent alone (control)
./run.sh retention       # B: default cleanup interval
./run.sh retention 2s    # B: cleanup interval of 2 s
```

Ports start at `PORT_BASE` (default 20040): admin, ingress, SDK, server node.
Each handler writes a line to a file outside the journal when it runs, so
the drivers can count real executions.

## A. Kill also kills children started with a one-way send

### What the docs say

<https://docs.restate.dev/services/invocation/managing-invocations#kill>:

> Note that one-way calls and delayed calls are not killed because they're
> detached from the originating call tree.

The same page, on cancel:

> One-way calls (`ctx.send()`) and delayed calls (`ctx.sendDelayed()`) are
> detached from the call tree. They will be scheduled and execute fully even
> if the originating invocation is cancelled.

Source: `docs/services/invocation/managing-invocations.mdx`, lines 216 and
85, in `restatedev/docs-restate` at commit `4ccbac4`. The live page shows
the same text.

### Setup

`Parent.start` starts `Child.wait` twice. The first child is started with a
one-way send (`ctx.serviceSendClient(child).wait(...)`). The second is
started with a request-response call, and the parent waits for it. Each
child sleeps 8 s. Once both children have started, the driver sends
`PATCH /invocations/<parent>/kill` (or `/cancel`, or nothing). It waits 12 s
and then reads `sys_invocation` and the parent's journal.

### Results

Two runs of each mode. Both runs of a mode gave the same result.

| Mode | Parent | One-way send child | Request-response child |
|---|---|---|---|
| kill | `[409] killed` | `[409] killed`, did not reach its end | `[409] killed`, did not reach its end |
| cancel | `[409] Cancelled` | success, reached its end | `[409] Cancelled`, did not reach its end |
| none | success | success, reached its end | success, reached its end |

Cancel behaved as the docs describe, but kill did not: the server also
killed the child started with a one-way send.

### Server source

`crates/worker/src/partition/state_machine/mod.rs` at `20efb1b`,
`kill_child_invocations`, lines 2201-2265. When the parent's pinned
protocol version is V4 or later (lines 2210-2213), it collects the
invocation id of every command tagged with `CallOrSend` metadata (lines
2215-2231) and kills all of them, without checking whether the command was
a call or a send.

`crates/invoker-impl/src/invocation_task/service_protocol_runner_v4.rs`
attaches that `CallOrSend` metadata to both `OneWayCall` commands (lines
1157-1160) and `Call` commands (lines 1206-1209).

For protocols below V4, the server takes an older branch (lines 2233-2255)
that collects only unfinished `Call` entries. The code comment on that branch,
at lines 2244-2246, says: "we neither
kill background calls nor delayed calls since we are considering them
detached from this call tree". The docs say the same thing, but the
SDK used here runs on protocol 7, so the server does not take that branch.

The repro does not start a delayed call, so I did not test what a kill
does to one.

## B. Idempotency retention lasts until the next cleanup pass

### What the docs say

<https://docs.restate.dev/services/configuration#retention-of-completed-invocations>,
under "Idempotency retention":

> How long Restate retains idempotency keys to prevent duplicate request
> processing.

(`docs/services/configuration.mdx`, line 57, at `4ccbac4`.)

The server configuration reference,
<https://docs.restate.dev/references/server-config>, describes the
`worker.cleanup-interval` setting (`RESTATE_WORKER__CLEANUP_INTERVAL`,
default `1h`):

> Cleanup interval: In order to clean up completed invocations, that is
> invocations invoked with an idempotency id, or workflows, Restate
> periodically scans among the completed invocations to check whether they
> need to be removed or not. This interval sets the scan interval of the
> cleanup procedure. Default: 1 hour.

(`docs/references/server-config.mdx`, lines 2583-2586.) The retention page
does not mention this interval. It does not say that a key stays in force
past its retention until the next scan.

### Setup

The `Once` service sets `idempotencyRetention: 3000` (the admin API reports
`idempotency_retention 3s`). The driver calls `Once/run` with an
`idempotency-key` header. It then sends the same request with the same key
8 s and 20 s after the first call completed. The handler writes a line each
time it runs. Its response also includes the time it ran.

### Results

Two runs with the default cleanup interval and two with `2s`. Both runs of
each setting gave the same result.

| Cleanup interval | Reissue at +8 s | Reissue at +20 s | Handler runs |
|---|---|---|---|
| default (1 h) | stored result returned, did not run | stored result returned, did not run | 1 |
| 2 s | ran again | ran again | 3 |

With the default interval, both reissues returned HTTP 200 with the
`ranAt` time of the first run. `sys_invocation` still had a row for the completed
invocation, with `completion_retention` `PT3S`. With a 2 s interval, each
reissue ran the handler again and returned a new `ranAt`. The invocation id
stayed the same each time, because the server derives the id from the key.

### Server source

All at `20efb1b`:

- `crates/types/src/config/worker.rs`: the `cleanup_interval` field and its
  doc comment (lines 62-67). The default is
  `NonZeroFriendlyDuration::from_secs_unchecked(60 * 60)` (line 277).
- `crates/worker/src/partition/cleaner.rs`: the cleaner runs its first scan after 20 to
  40 % of the interval (lines 150-152). Later scans run once per interval (lines
  155-156). The cleaner removes a completed invocation only when a scan finds that
  `now >= completed time + completion retention` (lines 217-223).
- `crates/worker/src/partition/state_machine/mod.rs`: a request whose
  idempotency key maps to an invocation in `Completed` state gets the
  stored response (lines 1161-1169). The server does not compare the
  retention with the current time on that path.

So the server returns the stored result for a key for at least the
service's idempotency retention, and until the next
cleanup scan removes it. With the default interval, the first scan comes
12 to 24 minutes after the server starts, and later scans come once an
hour. I watched only the first 20 s after the invocation completed.

## Files

- `package.json`, `package-lock.json`: exact pins.
- `serve.mjs`: the services `Parent`, `Child` and `Once`.
- `drive-kill.mjs`: scenario A. `drive-retention.mjs`: scenario B.
  `common.mjs`: shared helpers.
- `run.sh`: starts the server and the service, runs one scenario, cleans up.
- `results/`: output of every run listed above.
