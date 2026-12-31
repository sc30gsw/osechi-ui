---
name: verify-formal-seam
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/seam-states.ts, the merge of a part bound to a behaviour slot, the id the SDK is told, the id and class on the part, and the handlers that run until one prevents the default. Use when a change edits packages/core/src/headless.ts, packages/core/src/seam-states.ts or formal/seam.
---

# Verify formal seam

## The promise

A part bound to a behaviour slot tells the SDK the consumer's id, else the component's. The part's id is the consumer's, else the component's, else the SDK's. The class is ours alone. An event reaches the consumer's handler, then the component's, then the SDK's, until one prevents its default. An event whose default is already prevented still reaches the consumer and the component, and not the SDK.

`formal/seam/Seam.tla.ts` is the model of that merge for every combination of ids and clicks of the three sources, with the event already prevented or not. Its steps call the kernel in `packages/core/src/seam-states.ts`, which `bindSlot` calls, so tla-ts checks the model's rules on the code that ships.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/seam-states.ts`: `idToldTheSdk`, `idOnThePart`, `classOnThePart`, `hearsHandler`, `stopsDispatch` | The kernel `bindSlot` calls for the id, the class and whether a handler hears the event. |
| `packages/core/src/headless.ts`: `bindSlot` | `bindSlot` takes the id, the class and the dispatch from the kernel. No check of this skill renders a part: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/seam` | The model `Seam.tla.ts`, its chart setup `Seam.chart.ts` and its view `Seam.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-seam
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/seam/Seam.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The SDK is told the consumer's id, else the component's.
- The part's id is the first of the consumer, the component and the SDK.
- The class is ours alone.
- Handlers run in order until one prevents the default.
- The SDK never hears an event whose default is already prevented.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Style merge, refs, and a handler written as Solid's bound pair stay with `verify-headless-seam`.

## What this does not check

- Generated consumer, component and slot props on a real `bindSlot`, which `verify-headless-seam` checks.
- The page in each engine, which the playground's behaviour-seam tests drive.
