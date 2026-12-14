# A call raced with a sleep: a cancel journaled before the call's invocation id

A minimal reproducer for
[restatedev/sdk-shared-core#132](https://github.com/restatedev/sdk-shared-core/issues/132),
on `@restatedev/restate-sdk` 1.19.0 and `restate-server` 1.8.1.

`service.ts` is the whole service, and `drive.ts` drives it. `drive.ts` sends
`Parent/run`, cancels it 100 ms later, and six seconds after sending it prints
the invocation's journal and status.

`Parent/run` races a service call with a 300 ms sleep. On its first attempt it
busy-waits for 1.5 s before issuing the call, so the cancel (at 100 ms) and the
sleep's completion (at 300 ms) reach the journal before the call's invocation
id. After the race it throws once, as a crash or a transient error might, so
Restate retries the invocation and replays its journal.

## Running it

Node runs the `.ts` files directly (tested on Node 26.6.0). Ports 8080, 9070
and 9080 must be free.

```sh
npm ci
./run.sh 5      # five invocations; the service's output is in service.log
```

## What happens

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

The first attempt's race resolved with the sleep, and the next await rejected
with `CancelledError`. Every replay then failed with:

```
RestateError: (570) Found a mismatch between the code paths taken during the previous execution and the paths taken during this execution.
 - The previous execution ran and recorded the following: 'sleep' (index '4')
 - The current execution attempts to perform the following: 'send signal'
```

When `drive.ts` read the invocation six seconds after sending it, its status
was still `ready`: Restate was still retrying it.
