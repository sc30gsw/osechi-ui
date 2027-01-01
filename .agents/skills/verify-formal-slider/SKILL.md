---
name: verify-formal-slider
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/slider-states.ts, which of onChange and onChangeEnd a Slider calls, and with what, as its track is pressed, dragged and released, keys move it, it is switched off and its app takes, refuses or writes the value, and replays every step of the model's state graph against the built Slider in the browser project. Use when a change edits Slider, packages/core/src/Slider.tsx, packages/core/src/slider-control.ts, packages/core/src/slider-states.ts, formal/slider, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal slider

## The promise

A drag calls `onChange` with each new value, and `onChangeEnd` once, at the release, with the last value it asked for. A key calls both at once. A slider that is switched off calls neither, a drag that it was in the middle of included.

`formal/slider/Slider.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/slider-states.ts`, through which `Slider` decides what to call, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/slider-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, and compares the calls, the value shown and whether the thumb is dragged.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/slider-states.ts`: `afterSignal` | The pure kernel that decides what a press, a move, a key and a release call. |
| `packages/core/src/slider-control.ts`: `createSliderControl` | The code that steps the kernel for the pointer and the keys. |
| `packages/core/src/Slider.tsx`: `Slider` | The component that calls it, which the browser replay drives. |
| `formal/slider` | The model `Slider.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/slider-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 6 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-slider
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/slider/Slider.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A drag tells each new value and ends nothing before the release.
- A release ends with the last value the drag, or a key during it, asked for.
- A press that is released with no value asked for ends nothing.
- A key tells and ends at once.
- A slider that is switched off calls nothing.
- A value that the app refuses stays as it was, and the app is asked again.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The value is one of three. Which value a place on the track or a key gives, `packages/core/tests/slider.browser.test.tsx` and the component spec hold.

## What this does not check

- The order of the frames of a drag, which `verify-formal-scrub` holds for `createMove`.
- A callback that changes the slider while it runs.
