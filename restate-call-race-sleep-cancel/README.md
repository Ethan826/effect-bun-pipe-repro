# Replay fails when Restate journals a cancel before a call's invocation id

A minimal reproducer for
[restatedev/sdk-shared-core#132](https://github.com/restatedev/sdk-shared-core/issues/132),
on `@restatedev/restate-sdk` 1.19.0 and `restate-server` 1.8.1.

`service.ts` is the whole service. `drive.ts` sends `Parent/run`, cancels it
100 ms later, and six seconds after sending it prints the invocation's journal
and status.

On each attempt, `Parent/run`:

1. starts a 300 ms sleep and sleeps 1 ms;
2. on the first attempt only, busy-waits for 1.5 s;
3. calls `Child/slow` and races the call with the 300 ms sleep;
4. sleeps 50 ms;
5. on the first attempt only, throws an error to force a retry, so that
   Restate replays the invocation's journal as it would after a crash.

Because of the busy-wait, Restate journals the cancel (at 100 ms;
`Notification: Signal` in the journal) and the 300 ms sleep's completion
before the call's invocation id.

## Run five invocations with `./run.sh`

The runs below used Node 26.6.0, which runs the `.ts` files directly. Ports
8080, 9070 and 9080 must be free.

```sh
npm ci
./run.sh 5      # five invocations; the service's output is in service.log
```

## Every replay fails with 570

In each of five runs on 1.19.0 the journal was:

```
0 Command: Input
1 Command: Sleep
2 Command: Sleep
3 Notification: Sleep
4 Notification: Signal
5 Notification: Sleep
6 Command: Call
7 Notification: CallInvocationId
8 Command: Sleep
9 Command: SendSignal
10 Notification: Call
11 Notification: Sleep
```

The first attempt's race resolved with the sleep, and its next await, the
50 ms sleep, rejected with `CancelledError`. Every replay then failed with:

```
RestateError: (570) Found a mismatch between the code paths taken during the previous execution and the paths taken during this execution.
 - The previous execution ran and recorded the following: 'sleep' (index '4')
 - The current execution attempts to perform the following: 'send signal'
```

The SDK numbers only commands in that message, so "index 4" is the `Sleep`
command at journal index 8, the 50 ms sleep.

When `drive.ts` read the invocation six seconds after sending it, its status
was still `ready`: Restate was still retrying it.
