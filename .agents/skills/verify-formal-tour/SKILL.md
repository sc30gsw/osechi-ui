---
name: verify-formal-tour
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/tour-states.ts, which step a Tour shows, when it shows beacons and which of onStepChange, onStepClose, onStepOpen and onClose it calls, as the tour starts and stops, its buttons, the arrow keys, Escape and its beacons are used, the app writes the step, refuses one or keeps the tour active, a target comes and goes and the last step leaves and comes back, and replays every step of the model's state graph against the built Tour in the browser project. Use when a change edits Tour, Tour.Root, createTour, packages/core/src/Tour.tsx, packages/core/src/tour-base.ts, packages/core/src/tour-states.ts, packages/core/src/tour-steps.tsx, packages/core/src/tour-step.tsx, formal/tour, packages/core/tests/tour-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal tour

## The promise

While a `Tour` is active it shows the step it is on, or in `mode="beacon"` a beacon for each step until one is pressed, and never both. A step that opens is reported by `onStepOpen` once, and by `onStepClose` once as it closes, before the next one opens and before `onClose`. Going on leads to the step after, or ends the tour at the last one. Going back stops at the first. A tour that holds its own step starts again at `defaultStep`. A target that comes or leaves moves the tooltip and calls nothing.

When this breaks, an app counts a step twice or never, a tour skips a step or ends early, or a beacon stays beside an open step.

`formal/tour/Tour.tla.ts` is the model of that behaviour, for three steps of which the last one can leave. Its steps call the kernel in `packages/core/src/tour-states.ts`, through which `Tour` decides what shows and what it reports, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/tour-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `Tour` and reads the step, the counter, the beacons, whether the tooltip is in the middle of the window, and the callbacks in their order.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/tour-states.ts`: `openStepOf`, `stepAfter`, `stepBefore`, `reportOf`, `showsBeacons` | The pure kernel that says which step is open, where a move leads, what to report and whether beacons show. |
| `packages/core/src/tour-base.ts`: `createTourBase` | It holds the step and the pressed beacon, hears the keys, and calls the callbacks. Only the browser replay covers it. |
| `packages/core/src/Tour.tsx`, `packages/core/src/tour-steps.tsx`, `packages/core/src/tour-step.tsx` | They read the steps, find their targets and draw. Only the browser replay covers them. |
| `formal/tour` | The model `Tour.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/tour-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-tour
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/tour/Tour.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the last steps it took on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The tooltip comes and goes at once: `transitionProps` has a duration of 0.
- The replay uses Escape for `dismiss`. Skip, the close button and a press on the overlay call the same `close`, which `tour.browser.test.tsx` and `tour-focus.browser.test.tsx` in `packages/core/tests` check.

## What this does not check

- Where the tooltip, the hole and the beacons lie, the focus, the scroll to a target and the top layer, which `tour-place`, `tour-beacons`, `tour-focus`, `tour-scroll` and `tour-top-layer.browser.test.tsx` in `packages/core/tests` check.
- `Tour.Root` in the replay. It shares `createTourBase`, and the `Tour` entries of `verify-component-spec` check it.
- The keys in a page written right to left, which `packages/core/tests/tour-focus.browser.test.tsx` checks.
