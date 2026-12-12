# An oversized `ctx.run` result makes the closure run again on every retry

With `@restatedev/restate-sdk` 1.18.4 and `restate-server` 1.8.1, a
`ctx.run` closure whose result is larger than the server's message size
limit runs again on every retry. The server rejects the message that
contains the result and does not write a run completion to the journal. It
logs that it will retry and starts a new attempt, and the SDK runs the
closure again.
Its side effect repeats on every attempt until the invocation is killed
(here, by the driver after 20 s).

## What is here

- `serve.mjs`: a `Big` service with one handler, `run`. The handler takes
  `{ bytes }` and runs one `ctx.run` closure. The closure appends
  `effect <id>` to a counter file, outside the journal, and returns a
  string of `bytes` characters. The handler also writes `start <id>` at
  the top of each attempt and `end <id>` after the closure's result
  arrives.
- `drive.mjs`: sends one invocation per case, then for 20 s reads
  `sys_invocation` every 250 ms (status, `retry_count`, `last_failure`)
  and the counter file. If the invocation has not completed by then, the
  driver kills it. It writes one JSON line per invocation to `rows.jsonl`.
- `run.sh`: starts `restate-server` from `node_modules/.bin` and the
  service, registers the service, runs the driver, prints the counter
  file, then stops both processes and removes the server's state
  directory.
- `results/`: the output of the four runs reported below. Each
  `run-*.txt` is the console output. Each folder contains that run's
  `rows.jsonl`, counter file, server log and SDK log.

## Running it

Node 26 and npm. The server package fetches a binary for your platform.

```sh
npm ci
LIMIT=1MiB CASES=under:65536,between:1258291,over:1572864 ./run.sh limit1mib-1
CASES=under:65536,over:34603008 ./run.sh default
```

The ports are 20020 to 20023. Set `PORT_BASE` to move them. Each run
writes `out-<tag>/`.

## How run.sh sets the limit

The setting is `worker.invoker.message-size-limit`. Its default is the
value of `networking.message-size-limit`, which defaults to 32 MiB.
`run.sh` sets it through the environment when `LIMIT` is given:

```
RESTATE_WORKER__INVOKER__MESSAGE_SIZE_LIMIT=1MiB
```

The server adds 256 KiB to the configured value before it checks a
message (a quarter of a 1 MiB overhead constant). So the limit that
applies is 1,310,720 bytes with `1MiB`, and 33,816,576 bytes at the
default. These numbers appear in the error message. The server rejects a message
when its length is greater than or equal to the limit.

Sizes used:

| case | result length | limit in force | outcome |
|---|---|---|---|
| under | 64 KiB | 1,310,720 | completes |
| between | 1,258,291 (1.2 MiB) | 1,310,720 | completes; above the configured 1 MiB but below the limit in force |
| over | 1,572,864 (1.5 MiB) | 1,310,720 | repeats |
| over, default limit | 34,603,008 (33 MiB) | 33,816,576 | repeats |

## Results

On a 10-core Apple silicon Mac, macOS 26.5 (Darwin 25.5.0), Node 26.6.0,
npm 11.18.0, on 2026-12-12. The driver watched each invocation for 20 s and
killed it if it had not completed.

| run | case | effects | attempts | final status before kill | retry errors in server log |
|---|---|---|---|---|---|
| limit1mib-1 | under | 1 | 1 | completed, success | 0 |
| limit1mib-1 | between | 1 | 1 | completed, success | 0 |
| limit1mib-1 | over | 5 | 5 | ready (killed) | 5 |
| limit1mib-2 | under | 1 | 1 | completed, success | 0 |
| limit1mib-2 | between | 1 | 1 | completed, success | 0 |
| limit1mib-2 | over | 6 | 6 | ready (killed) | 6 |
| limit1mib-3 | under | 1 | 1 | completed, success | 0 |
| limit1mib-3 | between | 1 | 1 | completed, success | 0 |
| limit1mib-3 | over | 5 | 5 | ready (killed) | 5 |
| default | under | 1 | 1 | completed, success | 0 |
| default | over | 6 | 6 | ready (killed) | 6 |

"Effects" counts `effect <id>` lines in the counter file. "Attempts"
counts `start <id>` lines. No "over" invocation ever wrote
`end <id>`.

For every "over" invocation:

- The invocation's status went from `backing-off` to `ready` and stayed
  between those two until the kill. The invocation never reached
  `completed` or `paused`.
- `completion_failure` was empty.
- `last_failure` read, with error code `RT0003`:
  `[500 Internal] message encoding error: hit message size limit: 1572872 >= 1310720`
  (with `1MiB`), and
  `[500 Internal] message encoding error: hit message size limit: 34603017 >= 33816576`
  (at the default).
- The highest `retry_count` the driver saw while polling was 1 or 2, lower
  than the number of attempts the service logged. I did not look into why.
- The journal had two entries: `0 Command: Input` and
  `1 Command: Run effect`. There was no `Notification: Run`. The
  invocations that completed had `Notification: Run` at index 2 and
  `Command: Output` at index 3.
- The server log shows `Invocation error, retrying in ...` once per
  attempt, each with the size limit error.
- The SDK log shows `Invocation suspended` after each attempt and
  `Replaying invocation` at the start of each later one. The SDK did not
  raise an error of its own.

The server log gives the delay before each retry. The first two were
about 0.6 s and about 1 s, which is consistent with an exponential retry policy. The server was still
retrying when the driver killed the invocation at 20 s.

## Source lines checked

I read these with `gh api` at tag `v1.8.1` of `restatedev/restate`.

- `crates/types/src/config/worker.rs` lines 432-441: the doc comment of
  `message_size_limit` in `InvokerOptions` (section `worker.invoker`,
  kebab-case keys). It says: "If a service sends a message larger than
  this limit, the invocation will fail." It also says the value defaults
  to `networking.message-size-limit` and that the server clamps it to that
  value.
- `crates/types/src/config/worker.rs` lines 569-582: `message_size_limit()`
  falls back to `DEFAULT_MESSAGE_SIZE_LIMIT` and, outside tests, adds
  `MESSAGE_SIZE_OVERHEAD.div_ceil(4)`.
- `crates/types/src/config/mod.rs` line 23: `DEFAULT_MESSAGE_SIZE_LIMIT`
  is `32 * 1024 * 1024`.
- `crates/types/src/net/connect_opts.rs` line 21: `MESSAGE_SIZE_OVERHEAD`
  is `1024 * 1024`.
- `crates/service-protocol-v4/src/message_codec/encoding.rs` lines 31-33
  and 281-285: the decoder returns `EncodingError::MessageSizeLimit` when
  a message header's length is at or above the limit. That error's display
  text is the error text seen above.
- `crates/invoker-impl/src/error.rs` lines 225-231: `is_transient()`
  returns false for `NotInvoked` and for `OutOfMemory` of kind
  `UpperBoundExceeded`, and true for every other error. The `Encoder`
  variant that wraps `EncodingError` (lines 65-70) is not one of the
  exceptions. The `Encoder` variant's display text,
  `message encoding error: {0}`, is the
  prefix of the `last_failure` text seen above.

## Possible cause

What follows is a guess from the lines above. I did not trace the code path.
The SDK sends the closure's result to the server in one message. The
server's decoder rejects that message for its size
(`encoding.rs` 281-285). The invoker wraps the error as an encoding
error, which `is_transient()` (`error.rs` 225-231) treats as
retryable. So the attempt ends without a run completion in the journal,
and on the next attempt the SDK replays to the `Run` command and runs the
closure again. The closure returns the same size each time, so the server
rejects the result on every attempt.
