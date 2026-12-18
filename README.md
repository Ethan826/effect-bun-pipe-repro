# Issue reproductions

Minimal reproductions for bugs I have reported, or am reporting, upstream,
one folder each.
Every folder pins exact versions and has its own README with how to run it
and what I saw.

| Folder | Report | Status |
|---|---|---|
| [`bun-50400-pipe-under-load/`](bun-50400-pipe-under-load/) | [oven-sh/bun#50400](https://github.com/oven-sh/bun/issues/50400), [Effect-TS/effect#11803](https://github.com/Effect-TS/effect/issues/11803) | Fixed in Bun 1.4.6 canary |
| [`retrosheet-event-file-errors/`](retrosheet-event-file-errors/) | Email to Retrosheet, not yet sent | 59 of 59 claims prove on the files of 2026-12-16, still current on 2026-12-18 |
| [`restate-cancel-before-call-id/`](restate-cancel-before-call-id/) | [restatedev/sdk-shared-core#132](https://github.com/restatedev/sdk-shared-core/issues/132) | Reproduces on SDK 1.18.4, server 1.8.1 |
| [`restate-call-race-sleep-cancel/`](restate-call-race-sleep-cancel/) | [restatedev/sdk-shared-core#132](https://github.com/restatedev/sdk-shared-core/issues/132) | Minimal reproducer; reproduces on SDK 1.19.0, server 1.8.1 |
| [`restate-run-result-unserializable/`](restate-run-result-unserializable/) | [restatedev/sdk-typescript#850](https://github.com/restatedev/sdk-typescript/issues/850) | Reproduces on SDK 1.18.4, server 1.8.1 |
| [`restate-run-result-oversized/`](restate-run-result-oversized/) | [restatedev/restate#6266](https://github.com/restatedev/restate/issues/6266) | Reproduces on SDK 1.18.4, server 1.8.1 |
| [`restate-docs-kill-and-retention/`](restate-docs-kill-and-retention/) | [restatedev/docs-restate#459](https://github.com/restatedev/docs-restate/issues/459) | Reproduces on SDK 1.18.4, server 1.8.1 |

This repository was `effect-bun-pipe-repro` until 2026-12-12. Links to the
old name redirect here.
