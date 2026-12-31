---
name: verify-formal-scrub
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/primitives/src/internal-scrub-decisions.ts, which callbacks a drag of createMove or createRadialMove calls, and in what order, as it is pressed, moved, given its frame, released, cancelled, and as its element or its owner goes, and replays every step of the model's state graph against the two primitives in the browser project. Use when a change edits createMove, createRadialMove, packages/primitives/src/internal-scrub.ts, packages/primitives/src/internal-scrub-decisions.ts, formal/scrub, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal scrub

## The promise

A drag calls `onScrubStart` once and `onScrubEnd` once, and gives values only between the two. `createMove` gives a position at most once per frame, and a release or a cancelled touch gives the last one before `onScrubEnd`, which runs in a task after it. `createRadialMove` gives a value at once, and `onChangeEnd` and `onScrubEnd` run inside the release. A press during the wait for the end ends the old drag first. An element that goes away ends the drag. A disposed owner calls nothing and leaves no frame and no task waiting.

`formal/scrub/Scrub.tla.ts` is the model of that behaviour, for both primitives. Its steps call the kernels in `packages/primitives/src/internal-scrub-decisions.ts`, through which both decide what they hold and call after each event, so tla-ts checks the model's rules on the code that ships. `packages/primitives/tests/internal-scrub.browser.test.ts` ties the model to the primitives: it takes every step from every state on a real page, by mouse and by touch, and compares the callbacks, their order, `active`, and whether a frame or a task waits.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-scrub-decisions.ts`: `moveAfter`, `radialMoveAfter` | The pure kernels that decide what a drag holds and calls after each event. |
| `packages/primitives/src/internal-scrub.ts`: `createScrub` | The code that steps a kernel and keeps the frame, the task and the page's listeners, which the browser replay drives. |
| `packages/primitives/src/create-move.ts`, `packages/primitives/src/create-radial-move.ts` | The two primitives the browser replay mounts. |
| `formal/scrub` | The model `Scrub.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/internal-scrub.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-scrub
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/scrub/Scrub.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- `onScrubStart` runs exactly when a drag turns on, and `onScrubEnd` once for each drag that is not ended by the disposal of its owner.
- A value comes only during a drag or at its release, and never after `onScrubEnd`.
- A release or a cancelled touch loses no position that waits for its frame.
- A released drag of `createMove` always gets its `onScrubEnd`.
- After the disposal nothing is called and nothing waits.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The browser runs the task that ends a drag at some time. The model asks this as fairness.
- The browser replay holds back `requestAnimationFrame` and `setTimeout` and runs their callbacks when the model takes the step. A frame and a task never wait together.

## What this does not check

- The owner leaving by a rerun of the computation the primitive was called in, a press during its disposal, and a callback that throws, which the `lifecycle`, `handlers` and `options` contracts of the two hold. The model's `dispose` step disposes a root.
- The numbers that `onChange` gets, the direction, the step, the defaults that a press prevents, and `shouldStart`, which can keep a press from being the model's `press` step, which the contracts and tests of `verify-primitives` hold.
- A drag by two fingers or by a finger and the mouse at once. The model has one pointer.
