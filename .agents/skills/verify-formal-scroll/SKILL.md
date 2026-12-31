---
name: verify-formal-scroll
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/primitives/src/internal-scroll-decisions.ts, the direction, the reveal progress and the callbacks of a header as the page scrolls up, down and sideways and as a resize starts and settles, and replays every step of the model's state graph against createHeadroom and createScrollDirection in the browser project. Use when a change edits createHeadroom, createScrollDirection, packages/primitives/src/internal-scroll.ts, packages/primitives/src/internal-scroll-decisions.ts, formal/scroll, packages/primitives/tests/support/model-graph.ts.
---

# Verify formal scroll

## The promise

A header at or above `fixedAt` shows in full, also when a resize that is still settling put the page there. Outside that zone a scroll down never reveals it and a scroll up never hides it, each by its own distance over `scrollDistance`, or fully when that is `0`. While a resize settles, a scroll turns no direction, calls no `onRelease`, and changes the progress only by entering the zone. `onPin` and `onRelease` take turns, and a scroll with no vertical move changes and calls nothing.

`formal/scroll/Headroom.tla.ts` is the model of that behaviour over five scroll positions, a `fixedAt` of 0 or 1 and a distance of 0, 2 or 3. Its steps call the kernel in `packages/primitives/src/internal-scroll-decisions.ts`, through which the primitives decide, so tla-ts checks the model's rules on the code that ships. `packages/primitives/tests/create-headroom.browser.test.ts` ties the model to `createHeadroom` and `createScrollDirection`: it takes every step of the graph in every engine and compares the direction, the progress and the callbacks.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-scroll-decisions.ts`: `scrolledTo`, `directionOf`, `headroomAt`, `headroomAfterScroll`, `headroomAfterShift`, `headroomCalls` | The pure kernel the scroll fold, the headroom and the scroll direction decide through. |
| `packages/primitives/src/internal-scroll.ts`: `createScrollFold`, `packages/primitives/src/create-headroom.ts`, `packages/primitives/src/create-scroll-direction.ts` | The primitives that call the kernel. Only the browser replay covers them. |
| `formal/scroll` | The model `Headroom.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/create-headroom.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-scroll
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/scroll/Headroom.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The progress stays between hidden and fully shown, and is full in the fixed zone.
- A scroll down never raises the progress and a scroll up never lowers it.
- A settling resize turns no direction and releases nothing, and every resize settles.
- `onPin` runs only on a header that is not pinned, and `onRelease` only on one that is.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Five positions stand for any number: each rule compares two positions and `fixedAt`.
- The settle is one step. The 300 ms it takes are a timer the browser replay moves by hand.

## What this does not check

- A live change of `fixedAt` or `scrollDistance`, and a negative `scrollDistance`, which `verify-primitives` checks.
- Real scrolls: the browser replay sets the window's position and sends the event. `verify-primitives` scrolls the window for real.
- How the page hydrates, which `verify-primitives` checks.
