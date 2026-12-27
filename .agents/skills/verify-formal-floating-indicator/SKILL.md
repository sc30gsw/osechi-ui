---
name: verify-formal-floating-indicator
description: Model-checks with TLC, on a hand-written TLA+ model, where one FloatingIndicator lies, whether it slides there or jumps and which of onTransitionStart and onTransitionEnd it calls, as its target changes, comes and goes, is resized, is moved by anything else or takes another place among its siblings, and as an indicator that waits for its parent is shown, and replays every step of the model's state graph against the kernel in packages/core/src/floating-indicator-states.ts that FloatingIndicator calls. Use when a change edits FloatingIndicator, packages/core/src/create-floating-indicator.ts, packages/core/src/floating-indicator-states.ts, packages/core/src/floating-indicator-place.ts, packages/core/src/floating-indicator-moves.ts, formal/floating-indicator, tests/formal-floating-indicator-differential.test.ts or tests/support/formal-floating-indicator-successors.ts.
---

# Verify formal floating indicator

## The promise

At rest the indicator is on the layout place of its target. It slides to another target, and to a target of the same size that moved because the children changed. It jumps after a resize of the target and after a move of any other cause, and when the children change and the target has another size. It takes its first place, and its place after it had none, without a slide. A slide calls `onTransitionStart`, and `onTransitionEnd` once it ends. A place that differs by less than a pixel is a reading error of a target that a press draws smaller: it ends no slide and starts none, and the indicator takes the exact place once the slide ends. A slide that another one interrupts never ends, and what is left of it changes nothing. An indicator that is hidden does not slide.

`formal/floating-indicator/FloatingIndicator.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `FloatingIndicator.cfg`. The model restates the kernel in `packages/core/src/floating-indicator-states.ts`, which `createFloatingIndicator` steps with each place it reads. `tests/formal-floating-indicator-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/floating-indicator.browser.test.tsx` holds the built component to the same promise in the browser, with real layout and transitions.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/floating-indicator-states.ts`: `indicatorAfter`, `settledBy`, `callAfter` | The pure kernel that decides between a slide and a jump, and which callback runs. |
| `packages/core/src/create-floating-indicator.ts`: `createFloatingIndicator` | What makes the component read the place again, that each cause which finds another place starts the watch again, and what stops a slide. |
| `packages/core/src/floating-indicator-place.ts`: `placeOver`, `clippingBetween`, `isAround`, `rootsAround` | The layout place of the target inside the parent, which no transform changes, the elements between them that clip it, and the trees whose transitions show the indicator. |
| `packages/core/src/floating-indicator-moves.ts`: `watchPlace` | Hears of a move of the target against the parent, whatever its cause, with one window for each axis. Once stopped it reports nothing and keeps no observer. |
| `formal/floating-indicator` | The model `FloatingIndicator.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-floating-indicator-differential.test.ts`, `tests/support/formal-floating-indicator-successors.ts` | The kernel replay, and the number of states pinned, 570. |
| `packages/core/tests/floating-indicator.browser.test.tsx` | The built component as its target and parent change. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-floating-indicator
```

## What holds

- The indicator has a place while its target is drawn, and that place is the target's.
- A place that differs by less than a pixel neither ends a slide nor starts one, and a slide ends on the exact place.
- A first place, a resize and another size are taken at once, and another target is slid to.
- While it slides, the last call was a start, and an end comes only from the slide under way.
- A slide that nothing interrupts ends.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The model has two targets, and four places, of which one is larger and one is less than a pixel off another. The entries of `FloatingIndicator` in the component spec hold the arithmetic of a place: borders, scroll, scale and direction. While the target, or an element between it and the parent, has a transform, the place comes from `offsetLeft` and its kin, in whole pixels.

## What this does not check

- A target with `position: fixed`. It does not move with its parent, no observer of the parent hears of it, and the indicator stays at the place it had when the target was chosen or resized.
- A parent, or an element around it, that stays rotated, skewed or mirrored. The place is corrected by one scale for each axis.
- A move of less than a pixel. The next change that is heard brings the indicator to the exact place.
- An inline target whose text changes and which moves, in the same frame, by exactly a third of what it lost in size. No observer hears of it.
- A move that no resize of the target or the parent comes with is followed one frame after it is painted. So is a resize in the frame after another change, while the watch starts again.
- A browser without `IntersectionObserver` or `ResizeObserver`. The indicator lies on its target when it is chosen, and does not hear what the missing one would tell.
- An indicator with `unstyled` takes part in the layout, so it can move its own target. It follows once in a frame, and where it lies is the caller's choice.
- The states are replayed against the kernel only. The browser test takes chosen paths, and not every step of the graph.
