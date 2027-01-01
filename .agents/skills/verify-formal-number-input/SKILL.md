---
name: verify-formal-number-input
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/core/src/number-text.ts and packages/core/src/number-steps.ts, what a NumberInput shows and tells as its user types, erases, steps and leaves, for a number that the field holds or an app takes, refuses or writes, under each clampBehavior, and replays every step of the model's state graph against the built NumberInput in the browser project. Use when a change edits NumberInput, packages/core/src/create-number-field.ts, packages/core/src/number-text.ts, packages/core/src/number-steps.ts, packages/core/src/number-format.ts, formal/number-input, packages/carousel/tests/support/steps-after-reset.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal number input

## The promise

A `NumberInput` tells its app each new number once, with what changed it. A step stops at `min` and `max` and says so. Leaving the field brings a number back inside with `clampBehavior="blur"`, and a field with `"strict"` never takes one outside. An app that refuses a number keeps the one it holds.

`formal/number-input/NumberInput.tla.ts` is the model of that behaviour. Its steps call the kernels that the component calls, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/number-input-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, where states that differ only in the last call told count as one, and compares the calls and the text shown.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/number-steps.ts`: `steppedNumber`, `numberOnLeaving`, `isWithin`, `canStep`, `isAtBound` | The pure kernel that decides where a step goes and what leaving the field makes of its number. |
| `packages/core/src/number-text.ts`: `editedNumber`, `digitsToShow`, `textOf`, `valueOf`, `caretRange`, `caretBefore` | The pure kernel that reads an edit of the shown text. |
| `packages/core/src/create-number-field.ts`: `createNumberField` | The field that steps both kernels, which the browser replay drives. |
| `formal/number-input` | The model `NumberInput.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 1052 states. |
| `packages/core/tests/number-input-model.browser.test.tsx`, `packages/carousel/tests/support/steps-after-reset.ts`, `packages/carousel/tests/steps-after-reset.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 9 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-number-input
```

When a kernel or the model changes, run `node scripts/check-model-guards.ts formal/number-input/NumberInput.tla.ts` too. It breaks the kernels in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Backspace takes back what one press typed.
- A step past an end stops at it, and tells `onMinReached` or `onMaxReached` only there.
- Leaving a second time changes nothing.
- A number left in the field is written in full, with no zeros that say nothing.
- A number that the app refuses stays as it was.
- Each new number is told once, one that the app writes included.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The user types the characters `3`, `.` and `-` at the end of a text of up to two characters, and steps by three between -2 and 4.

## What this does not check

- Prefixes, suffixes, separators, the caret inside the text and big integers, which `packages/core/tests/number-text.test.ts` and `packages/core/tests/number-input.browser.test.tsx` hold.
- A control that is held down, which `verify-formal-press-drag` holds for `createHoldRepeat`.
- A number that `decimalScale` rounds or fills with zeros, which `packages/core/tests/number-input.browser.test.tsx` holds.
