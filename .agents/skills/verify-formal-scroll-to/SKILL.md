---
name: verify-formal-scroll-to
description: Model-checks with TLC, on two hand-written TLA+ models, when createScroller drags, which click it swallows after a drag, and how a scroll of createScrollIntoView runs, finishes, is stopped by the user or is cancelled, replays every step of each model's state graph against the kernels in packages/primitives/src/internal-scroller-decisions.ts and internal-scroll-into-view-decisions.ts that the two primitives call, and against the primitives themselves in the browser project. Use when a change edits createScroller, createScrollIntoView, either kernel, formal/scroller, formal/scroll-into-view, tests/formal-scroll-to-differential.test.ts, tests/support/formal-scroll-to-successors.ts, packages/primitives/spec/frames.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal scroll to

## The promise

`createScroller` starts a drag only at a press of the primary button while `draggable`. The drag goes on wherever the pointer goes. It ends at the release, and it is dropped at a move with the button up, when the browser starts its own drag of what was pressed, and when the window loses focus. The release of a drag that moved more than five pixels swallows the clicks of its own task, wherever they land, and no later one. A key or a mouse button that goes down first ends the swallow, because a busy browser can run the task's timer late.

`createScrollIntoView` runs one scroll at a time. A scroll that reaches its target calls `onScrollFinish` once. A wheel or a touch move while it is `cancelable` ends it at the next frame and calls `onScrollCancel` once. `cancel` ends it at once and calls nothing. A scroll that nobody starts again ends.

`formal/scroller/Scroller.tla` and `formal/scroll-into-view/ScrollIntoView.tla` are the hand-written TLA+ specifications of that behaviour, and TLC checks every rule of their `.cfg` files. Each restates one kernel. `tests/formal-scroll-to-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. The browser tests of the two primitives tie the models to the primitives: they take every step from every state on a real page.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-scroller-decisions.ts`: `dragAfter` | The pure kernel of a drag and of the click it swallows. |
| `packages/primitives/src/create-scroller.ts`: `createScroller` | The primitive that steps it, which the browser replay drives with mouse events. |
| `packages/primitives/src/internal-scroll-into-view-decisions.ts`: `phaseAfter` | The pure kernel of a scroll: idle, running, or about to stop. |
| `packages/primitives/src/create-scroll-into-view.ts`: `createScrollIntoView` | The primitive that steps it, which the browser replay drives with a held clock and held frames. |
| `formal/scroller`, `formal/scroll-into-view` | The two models with their `.cfg`, chart setup and view. |
| `tests/formal-scroll-to-differential.test.ts`, `tests/support/formal-scroll-to-successors.ts` | The kernel replay, and the number of states pinned, 16 and 20. |
| `packages/primitives/tests/create-scroller.browser.test.ts`, `packages/primitives/tests/create-scroll-into-view.browser.test.ts` | The browser replay of every step of each graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-scroll-to
```

## What holds

- Only a press while `draggable` starts a drag, and only the release of a drag that moved far arms the swallow. A dropped drag does not.
- The swallow ends with the task of the release or at the next key or mouse button that goes down, and only then. So a press after the release does not lose its click to the drag before it.
- `onScrollFinish` runs only with the scroll at its target.
- `onScrollCancel` runs only for a scroll the user stopped, at the frame after.
- A scroll that is not `cancelable` is not stopped.

## Assumptions

- An engine sends the click of a release in the same task, so a timer of 0 ms runs after it.
- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A scroll of the model has two frames. What each longer scroll does between them is the step the model repeats.
- The browser replay holds the clock and the frames, so it says nothing about how smooth a scroll looks.

## What this does not check

- Where a scroll ends for each alignment, axis and offset, and which sides can scroll. The specs of the two primitives and `packages/primitives/tests/internal-scroll-geometry.test.ts` hold those.
- `createScrollSpy`, which has no state over time beyond its last answer. `packages/primitives/tests/create-scroll-spy.browser.test.ts` compares it with a plain search for generated headings.
- That the browser's own drag, a lost window and a lost button are real: the replay sends their events. `apps/playground/tests/scroll-hooks.e2e.ts` drags a real link.
