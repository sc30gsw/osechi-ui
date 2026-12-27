---
name: verify-formal-floating-indicator
description: Model-checks with TLC, on a hand-written TLA+ model, where one FloatingIndicator lies, whether it slides there or jumps and which of onTransitionStart and onTransitionEnd it calls, as its target changes, comes and goes, is resized, is moved by a sibling or takes another place among its siblings, and as an indicator that waits for its parent is shown, and replays every step of the model's state graph against the kernel in packages/core/src/floating-indicator-states.ts that FloatingIndicator calls. Use when a change edits FloatingIndicator, packages/core/src/create-floating-indicator.ts, packages/core/src/floating-indicator-states.ts, packages/core/src/floating-indicator-place.ts, formal/floating-indicator, tests/formal-floating-indicator-differential.test.ts or tests/support/formal-floating-indicator-successors.ts.
---

# Verify formal floating indicator

## The promise

At rest the indicator is on the layout place of its target. It slides to another target, and to a target of the same size that moved because the children changed. It jumps after a resize of the target or of an element that moves it, and when the children change and the target has another size. It takes its first place, and its place after it had none, without a slide. A slide calls `onTransitionStart`, and `onTransitionEnd` once it ends. A slide that another one interrupts never ends, and what is left of it changes nothing. An indicator that is hidden does not slide.

`formal/floating-indicator/FloatingIndicator.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `FloatingIndicator.cfg`. The model restates the kernel in `packages/core/src/floating-indicator-states.ts`, which `createFloatingIndicator` steps with each place it reads. `tests/formal-floating-indicator-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/floating-indicator.browser.test.tsx` holds the built component to the same promise in the browser, with real layout and transitions.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/floating-indicator-states.ts`: `indicatorAfter`, `settledBy`, `callAfter` | The pure kernel that decides between a slide and a jump, and which callback runs. |
| `packages/core/src/create-floating-indicator.ts`: `createFloatingIndicator` | What makes the component read the place again, and what stops a slide. |
| `packages/core/src/floating-indicator-place.ts`: `placeOver`, `elementsUpFrom`, `elementsThatMove`, `rootsAround`, `slideOf` | The layout place of the target inside the parent, which no transform changes, the elements whose size can move it, the trees whose transitions show it, and the transitions that are its slide. |
| `formal/floating-indicator` | The model `FloatingIndicator.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-floating-indicator-differential.test.ts`, `tests/support/formal-floating-indicator-successors.ts` | The kernel replay, and the number of states pinned, 336. |
| `packages/core/tests/floating-indicator.browser.test.tsx` | The built component as its target and parent change. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-floating-indicator
```

## What holds

- The indicator has a place while its target is drawn, and that place is the target's.
- A first place, a resize and another size are taken at once, and another target is slid to.
- While it slides, the last call was a start, and an end comes only from the slide under way.
- A slide that nothing interrupts ends.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The model has two targets, and three places of which one is larger. The entries of `FloatingIndicator` in the component spec hold the arithmetic of a place: borders, scroll, scale and direction. The place is in whole pixels, as `offsetLeft` gives it.

## What this does not check

- A target that moves while no element between it and the parent, and no child of one, is resized, nothing in the parent is added or removed, and no transition around it ends, such as one whose own margin changes. The indicator does not hear of it.
- The states are replayed against the kernel only. The browser test takes chosen paths, and not every step of the graph.
