---
name: verify-formal-seam
description: Model-checks with TLC, on a hand-written TLA+ model, the merge of a part bound to a behaviour slot, the id the SDK is told, the id and class on the part, and the handlers that run until one prevents the default, and replays every step of the model's state graph against the kernel in packages/core/src/seam-states.ts that bindSlot calls. Use when a change edits packages/core/src/headless.ts, packages/core/src/seam-states.ts, formal/seam, tests/formal-differential.test.ts or tests/support/formal-successors.ts.
---

# Verify formal seam

## The promise

A part bound to a behaviour slot tells the SDK the consumer's id, else the component's. The part's id is the consumer's, else the component's, else the SDK's. The class is ours alone. An event reaches the consumer's handler, then the component's, then the SDK's, until one prevents its default. An event whose default is already prevented still reaches the consumer and the component, and not the SDK.

`formal/seam/Seam.tla` is the hand-written TLA+ specification of that merge for every combination of ids and clicks of the three sources, with the event already prevented or not. TLC checks every rule of `Seam.cfg` over 864 states. The model restates the kernel in `packages/core/src/seam-states.ts`, which `bindSlot` calls. `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the bind the kernel gives is the one the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/seam-states.ts`: `idToldTheSdk`, `idOnThePart`, `classOnThePart`, `hearsHandler`, `stopsDispatch` | The kernel `bindSlot` calls for the id, the class and whether a handler hears the event. |
| `packages/core/src/headless.ts`: `bindSlot` | `bindSlot` takes the id, the class and the dispatch from the kernel. No check of this skill renders a part: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/seam` | The model `Seam.tla` with its `.cfg`, its chart setup `Seam.chart.ts` and its view `Seam.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's bind, and the number of states pinned, 864. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-seam
```

## What holds

- The SDK is told the consumer's id, else the component's.
- The part's id is the first of the consumer, the component and the SDK.
- The class is ours alone.
- Handlers run in order until one prevents the default.
- The SDK never hears an event whose default is already prevented.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Style merge, refs, and a handler written as Solid's bound pair stay with `verify-headless-seam`.

## What this does not check

- Generated consumer, component and slot props on a real `bindSlot`, which `verify-headless-seam` checks.
- The page in each engine, which the playground's behaviour-seam tests drive.
