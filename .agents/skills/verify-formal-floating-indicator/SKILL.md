---
name: verify-formal-floating-indicator
description: Model-checks with TLC, on a hand-written TLA+ model, where one FloatingIndicator lies, whether it slides there or jumps and which of onTransitionStart and onTransitionEnd it calls, as its target changes, comes and goes, is resized or takes another place among its siblings, and as an indicator that waits for its parent is shown, and replays every step of the model's state graph against the kernel in packages/core/src/floating-indicator-states.ts that FloatingIndicator calls. Use when a change edits FloatingIndicator, packages/core/src/create-floating-indicator.ts, packages/core/src/floating-indicator-states.ts, packages/core/src/floating-indicator-place.ts, formal/floating-indicator, tests/formal-floating-indicator-differential.test.ts or tests/support/formal-floating-indicator-successors.ts.
---

# Verify formal floating indicator

## The promise

The indicator is always on its target. It slides to another target and to a target that moved among its siblings, and it jumps after a resize. It takes its first place, and its place after it had none, without a slide. A slide calls `onTransitionStart`, and `onTransitionEnd` once it ends. A slide that another one interrupts never ends, and what is left of it changes nothing. An indicator that is hidden does not slide.

`formal/floating-indicator/FloatingIndicator.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `FloatingIndicator.cfg`. The model restates the kernel in `packages/core/src/floating-indicator-states.ts`, which `createFloatingIndicator` steps with each place it reads. `tests/formal-floating-indicator-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/floating-indicator.browser.test.tsx` holds the built component to the same promise in the browser, with real layout and transitions.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/floating-indicator-states.ts`: `indicatorAfter`, `settledBy`, `callAfter` | The pure kernel that decides between a slide and a jump, and which callback runs. |
| `packages/core/src/create-floating-indicator.ts`: `createFloatingIndicator` | What makes the component read the place again, and what stops a slide. |
| `packages/core/src/floating-indicator-place.ts`: `placeOver` | The place of the target inside the parent. |
| `formal/floating-indicator` | The model `FloatingIndicator.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-floating-indicator-differential.test.ts`, `tests/support/formal-floating-indicator-successors.ts` | The kernel replay, and the number of states pinned, 186. |
| `packages/core/tests/floating-indicator.browser.test.tsx` | The built component as its target and parent change. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-floating-indicator
```

## What holds

- The indicator has a place while its target is drawn, and that place is the target's.
- A first place and a resize are taken at once, and another target is slid to.
- While it slides, the last call was a start, and an end comes only from the slide under way.
- A slide that nothing interrupts ends.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The model has two targets and two places. The entries of `FloatingIndicator` in the component spec hold the arithmetic of a place: borders, scroll, scale and direction.

## What this does not check

- A target that moves with no resize of its own or of its parent, no change among the parent's children and no transition that ends. The indicator does not hear of it.
- The states are replayed against the kernel only. The browser test takes chosen paths, and not every step of the graph.
