---
name: verify-formal-range-slider
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/slider-pair.ts, which thumb of a RangeSlider a press takes and where a drag and the keys leave its two values, for several settings of minRange, maxRange and pushOnOverlap, on the grid of step and with restrictToMarks, and replays every step of the model's state graph against the built RangeSlider in the browser project. Use when a change edits RangeSlider, packages/core/src/RangeSlider.tsx, packages/core/src/slider-pair.ts, packages/core/src/slider-control.ts, formal/range-slider, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal range slider

## The promise

The lower value of a `RangeSlider` never passes the upper one, and the two keep at least `minRange` and at most `maxRange` between them, whichever thumb moves. A drag keeps the thumb it took. With `pushOnOverlap` off, only the thumb the user moves ever moves.

`formal/range-slider/RangeSlider.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/slider-pair.ts`, through which `RangeSlider` decides, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/range-slider-model.browser.test.tsx` ties the model to the built component: from every setting it takes every step of every state, and compares both values and whether the thumbs are dragged.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/slider-pair.ts`: `pairAfter`, `endAfter`, `endNear` | The pure kernel that decides which thumb moves and where to. |
| `packages/core/src/RangeSlider.tsx`: `RangeSlider` | The component that calls it, which the browser replay drives. |
| `formal/range-slider` | The model `RangeSlider.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/range-slider-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 24 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-range-slider
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/range-slider/RangeSlider.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Both values stay in reach, and the lower one never passes the upper one.
- The two keep `minRange` and `maxRange` between them, or with `restrictToMarks` a mark of their own each.
- With `pushOnOverlap` off, one of the two values stays at each step.
- A drag keeps its thumb until the release.
- A press on a thumb takes that thumb. Where both share a value it moves nothing, and the drag then takes the thumb on the side it goes to, once it is past both the value and the place of the press.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The values are 0 to 3, and the marks 0, 1 and 3. Other numbers, fractions among them, `packages/core/tests/slider-pair.test.ts` and the component spec hold.

## What this does not check

- Which of `onChange` and `onChangeEnd` run. `verify-formal-slider` holds the kernel that both sliders call for that, and `packages/core/tests/range-slider.browser.test.tsx` the calls of this one.
- A pointer between two marks and a second finger, which `packages/core/tests/range-slider.browser.test.tsx` holds.
