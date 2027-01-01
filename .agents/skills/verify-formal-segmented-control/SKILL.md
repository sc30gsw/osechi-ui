---
name: verify-formal-segmented-control
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/segmented-control-states.ts, which segment a SegmentedControl shows and what it asks its app for, as the user presses a segment, its form is reset, a segment is disabled, it can only be read and its app takes, refuses or writes the value, and replays every step of the model's state graph against the built SegmentedControl in the browser project. Use when a change edits SegmentedControl, packages/core/src/create-segmented-control.ts, packages/core/src/segmented-control-states.ts, packages/core/src/after-form-reset.ts, formal/segmented-control, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal segmented control

## The promise

A `SegmentedControl` starts at the first segment that is not disabled. A press asks the app for its segment, and only a value that is taken shows. A reset of the form brings the first segment back, unless the app holds the value, and tells the app nothing. A control that can only be read asks for nothing.

`formal/segmented-control/SegmentedControl.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/segmented-control-states.ts`, through which `SegmentedControl` decides what to hold and ask for, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/segmented-control-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, and compares the calls, the radio that is checked and the segment that is marked.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/segmented-control-states.ts`: `firstSegment`, `afterSegmentSignal` | The pure kernel that decides the segment at the start, and what a press and a reset hold and ask for. |
| `packages/core/src/create-segmented-control.ts`: `createSegmentedControl` | The state of the component, which steps the kernel, which the browser replay drives. |
| `formal/segmented-control` | The model `SegmentedControl.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 128 states. |
| `packages/core/tests/segmented-control-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 18 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-segmented-control
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/segmented-control/SegmentedControl.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A press asks for its segment once, unless the control can only be read.
- A segment that the app refuses is neither checked nor marked once the event is over.
- A reset brings back the first segment and calls nothing. It leaves a value that the app holds.
- A disabled segment is never asked for.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- There are two segments, and a value of the app that none of them stands for.

## What this does not check

- What the arrow keys and a finger make the browser send, and where the mark lies, which `packages/core/tests/segmented-control.browser.test.tsx` holds.
- A `data` that changes, which the same file holds.
