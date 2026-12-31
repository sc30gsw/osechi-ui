---
name: verify-formal-floating-indicator
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/floating-indicator-states.ts, where one FloatingIndicator lies, whether it slides there or jumps and which of onTransitionStart and onTransitionEnd it calls, as its target changes, comes and goes, is resized or takes another place among its siblings, and as an indicator that waits for its parent is shown, and checks the built component on chosen paths in the browser project. Use when a change edits FloatingIndicator, packages/core/src/create-floating-indicator.ts, packages/core/src/floating-indicator-states.ts, packages/core/src/floating-indicator-place.ts, formal/floating-indicator or packages/core/tests/floating-indicator.browser.test.tsx.
---

# Verify formal floating indicator

## The promise

At rest the indicator is on the layout place that its target had at the last change it hears of. It hears of another target or parent, a resize of either, a change of the parent's padding, a node that is added to the parent or taken out at any depth, another `dir` on `<html>`, and the end of a transition of the parent or of an element around it. It slides to another target, and to a target of the same size that moved because the children changed. It jumps after every other change, and when the children change and the target has another size. It takes its first place, and its place after it had none, without a slide. A slide calls `onTransitionStart`, and `onTransitionEnd` once it ends. A place that differs by less than a pixel is a reading error of a target that a press draws smaller: it ends no slide and starts none, and the indicator reads the place again once the slide ends. A slide that another one interrupts never ends, and what is left of it changes nothing. An indicator that is hidden does not slide.

`formal/floating-indicator/FloatingIndicator.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/floating-indicator-states.ts`, which `createFloatingIndicator` steps with each place it reads, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/floating-indicator.browser.test.tsx` holds the built component to the same promise in the browser, with real layout and transitions.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/floating-indicator-states.ts`: `indicatorAfter`, `settledBy`, `callAfter` | The pure kernel that decides between a slide and a jump, and which callback runs. |
| `packages/core/src/create-floating-indicator.ts`: `createFloatingIndicator` | What makes the component read the place again, that a resize is followed before paint with no loop error, that no observer is left behind, and what stops a slide. |
| `packages/core/src/floating-indicator-place.ts`: `placeOver`, `isAround`, `rootsAround` | The layout place of the target inside the parent, which no transform changes, and the trees whose transitions show the indicator. |
| `formal/floating-indicator` | The model `FloatingIndicator.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts and the states its `.chart.ts` gives, 570 states. |
| `packages/core/tests/floating-indicator.browser.test.tsx` | The built component as its target and parent change. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-floating-indicator
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/floating-indicator/FloatingIndicator.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The indicator has a place while its target is drawn, and that place is the one its target had at the last change that is heard.
- A place that differs by less than a pixel neither ends a slide nor starts one.
- A first place, a resize and another size are taken at once, and another target is slid to.
- While it slides, the last call was a start, and an end comes only from the slide under way.
- A slide comes to rest. The model takes it that the browser tells of the end of each slide that is still under way.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model has two targets, and four places, of which one is larger and one is less than a pixel off another. The entries of `FloatingIndicator` in the component spec hold the arithmetic of a place: borders, scroll, scale and direction. While the target, or an element between it and the parent, has a transform, the place comes from `offsetLeft` and its kin, in whole pixels.

## What this does not check

- A target that something else moves: a sibling that grows in a parent of fixed size, its own margin, the alignment or the `dir` of the parent, a scroller between them, text beside it, or `position: fixed`. The indicator stays where it was until the next change that is heard. The model has no step for such a move: its boxes are those of the last change that is heard.
- A parent, or an element around it, that stays rotated, skewed or mirrored. The place is corrected by one scale for each axis.
- An inline target whose text changes. A `ResizeObserver` gives an inline element no size, so the change is heard only when it resizes the parent.
- A resize that comes in the same frame after a report, such as from another `ResizeObserver`, is followed one frame late: the observers wait for the next frame, which keeps a loop error off the page.
- The exact place at the end of a slide while the target is still transformed. It can be off by less than a pixel until the next change that is heard.
- A browser without `ResizeObserver`. The indicator lies on its target when it is chosen, and does not hear of a resize.
- A panel that is kept out of the page and shown later inside a shadow tree or an iframe. Its place is read when it is shown and follows a resize. It does not hear a transition of an element around the panel, or another `dir` on the `<html>` of the iframe.
- An indicator with `unstyled` takes part in the layout, so it can move its own target. It follows once in a frame, and where it lies is the caller's choice.
- No test replays the whole graph on the built component. The browser test takes chosen paths, and not every step of the graph.
