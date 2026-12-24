---
name: verify-formal-scroll-area
description: Model-checks with TLC, on a hand-written TLA+ model, which edge one axis of a ScrollArea reports and when ScrollArea.Autosize tells that it overflows, as the axis scrolls, the other axis scrolls and the content grows and shrinks, replays every step of the model's state graph against the kernel in packages/core/src/scroll-area-states.ts that ScrollArea calls, and against the built ScrollArea.Autosize in the browser project. Use when a change edits ScrollArea, ScrollArea.Autosize, packages/core/src/scroll-area-states.ts, formal/scroll-area, tests/formal-scroll-area-differential.test.ts, tests/support/formal-scroll-area-successors.ts, packages/core/tests/scroll-area-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal scroll area

## The promise

A `ScrollArea` calls `onTopReached`, `onBottomReached`, `onLeftReached` or `onRightReached` once when a scroll arrives at that edge, and again only after the area has left it. Content that grows under an area at its end takes it away from the end, so the next scroll to the end calls the handler again, also when it arrives there in one step. Content that fits is at both edges, and the first scroll of the other axis reports the end. `ScrollArea.Autosize` calls `onOverflowChange` once for each change between content that fits and content that overflows.

`formal/scroll-area/ScrollArea.tla` is the hand-written TLA+ specification of that behaviour, for one axis. TLC checks every rule of `ScrollArea.cfg`. The model restates the kernel in `packages/core/src/scroll-area-states.ts`, through which `ScrollArea` decides which edges a scroll reached and which it remembers after a measurement. `tests/formal-scroll-area-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/scroll-area-model.browser.test.tsx` ties the model to the built component: it takes every step from each of the 11 states that a page reaches when it measures after each change, and compares the place, the edges reported and the overflow told.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/scroll-area-states.ts`: `edgesAt`, `edgesReached`, `edgesStillHeld`, `tellsOverflow` | The pure kernel: the edges an axis is at, the ones a scroll reports, the ones a measurement keeps, and whether to tell of the overflow. |
| `packages/core/src/ScrollArea.tsx`, `packages/core/src/ScrollAreaAutosize.tsx` | The components that call the kernel, which the browser replay drives. |
| `formal/scroll-area` | The model `ScrollArea.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-scroll-area-differential.test.ts`, `tests/support/formal-scroll-area-successors.ts` | The kernel replay, and the number of states pinned, 37. |
| `packages/core/tests/scroll-area-model.browser.test.tsx`, `packages/core/tests/direction-pages.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step from each of the 11 states that measured steps reach. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-scroll-area
```

## What holds

- An edge is reported only where the area is, and once until the area leaves it.
- A scroll of a measured area to an edge always reports it.
- A measured area remembers only the edges it is at, and has told whether it overflows.
- A change of the content is always measured.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The browser fires a scroll event when content that shrinks moves the area back to its start.
- The UI SDK measures the area after each change of its content's size. The model lets any other step come between the two, and the browser takes both in one frame.

## What this does not check

- The horizontal axis at its edges, right to left, the 1 px tolerance, the fades and `startScrollPosition`, which the entries of `verify-component-spec` hold.
- When a scrollbar shows, the thumb and the track, which are the UI SDK's. `apps/playground/tests/scroll-area.e2e.ts` drives them.
