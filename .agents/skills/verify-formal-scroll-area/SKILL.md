---
name: verify-formal-scroll-area
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/scroll-area-states.ts, which edge one axis of a ScrollArea reports and when ScrollArea.Autosize tells that it overflows, as the axis scrolls, the other axis scrolls, the text turns and the content grows and shrinks, and replays the steps of the model's state graph against the built ScrollArea.Autosize in the browser project. Use when a change edits ScrollArea, ScrollArea.Autosize, packages/core/src/scroll-area-states.ts, formal/scroll-area, packages/core/tests/scroll-area-model.browser.test.tsx, packages/core/tests/scroll-area.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal scroll area

## The promise

A `ScrollArea` calls `onTopReached`, `onBottomReached`, `onLeftReached` or `onRightReached` once when a scroll arrives at that edge, and again only after the area has left it. Content that grows under an area at its end takes it away from the end, so the next scroll to the end calls the handler again, also when it arrives there in one step. Content that fits is at both edges, and the first scroll of the other axis reports the end. A change of the direction of the text puts the area at one of its sides and reports nothing. `ScrollArea.Autosize` calls `onOverflowChange` once for each change between content that fits and content that overflows.

`formal/scroll-area/ScrollArea.tla.ts` is the model of that behaviour, for one axis. Its steps call the kernel in `packages/core/src/scroll-area-states.ts`, through which `ScrollArea` decides which edges a scroll reached and which it remembers after a measurement, so tla-ts checks the model's rules on the code that ships. Each step reads the edges of six areas, left to right and right to left, with each place up to the pixel where an edge is reached. `packages/core/tests/scroll-area-model.browser.test.tsx` ties the model to the built component: it takes every step but a turn from each of the 11 states that a page reaches when it measures after each change, and compares the place, the edges reported and the overflow told.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/scroll-area-states.ts`: `edgesAt`, `edgesReached`, `edgesStillHeld`, `tellsOverflow` | The pure kernel: the edges an axis is at, the ones a scroll reports, the ones a measurement keeps, and whether to tell of the overflow. |
| `packages/core/src/ScrollArea.tsx`, `packages/core/src/ScrollAreaAutosize.tsx` | The components that call the kernel, which the browser replay drives. |
| `formal/scroll-area` | The model `ScrollArea.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/scroll-area-model.browser.test.tsx`, `packages/core/tests/direction-pages.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step but a turn from each of the 11 states that measured steps reach. |
| `packages/core/tests/scroll-area.browser.test.tsx` | The turns of a mounted `ScrollArea`: under `DirectionProvider`, a change of direction reports no edge, and the scrolls after it report the edges they arrive at. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-scroll-area
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/scroll-area/ScrollArea.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- An edge is reported only where the area is, and once until the area leaves it.
- A scroll of a measured area to an edge always reports it.
- A measured area remembers only the edges it is at, each of them but the end of content that fits, and has told whether it overflows.
- A turn of the text reports nothing.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The browser fires a scroll event when content that shrinks moves the area back to its start.
- The UI SDK measures the area after each change of its content's size. The model assumes that a change is always measured, as the fairness of `measure`. The model lets any other step come between the two, and the browser takes both in one frame.

## What this does not check

- Content that shrinks and still overflows, where the browser moves the area to its new end, content that grows while the area is at its start or between its ends, and a change of the viewport's own size.
- The horizontal axis at its edges on a page and the fades, which the entries of `verify-component-spec` hold, with the pixel within which each edge is reached.
- When a scrollbar shows, the thumb and the track, which are the UI SDK's. `apps/playground/tests/scroll-area.e2e.ts` drives them.
