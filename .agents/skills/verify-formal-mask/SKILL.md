---
name: verify-formal-mask
description: Model-checks with tla-ts, on models in TypeScript that call the kernel in packages/primitives/src/internal-mask-decisions.ts, what a typed character, a paste, Backspace, Delete, a cut, an erasing without a key, an arrow and a click leave in a masked field from every caret and selection, and what createMask holds and calls through edits, undo, redo, focus, blur and reset, and replays every step of each model's state graph against the primitive itself in the browser project. Use when a change edits createMask, packages/primitives/src/internal-mask.ts, packages/primitives/src/internal-mask-field.ts, packages/primitives/src/internal-mask-decisions.ts, formal/mask, packages/primitives/tests/create-mask.browser.test.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal mask

## The promise

An erasing in a masked field takes the characters it was meant to take and no others, a typed character stands in a slot that takes it, and an edit leaves one caret, inside the value. Backspace never sticks on a literal, with a key or without one. `onChangeRaw` runs exactly when the raw value changes, on a reset too, and `onComplete` exactly when the last slot fills. Undo and redo are each other's inverse, and a new edit forgets what was undone. With `autoClear`, an unfinished value never outlives the focus.

`formal/mask/MaskEdit.tla.ts` and `formal/mask/MaskHistory.tla.ts` are the models of that behaviour. Their steps call the kernel in `packages/primitives/src/internal-mask-decisions.ts`, through which `createMask` decides each step. So tla-ts checks the models' rules on the code that ships. `packages/primitives/tests/create-mask.browser.test.ts` ties the models to the primitive in a real field.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-mask-decisions.ts` | The pure kernel that decides the value, the caret and the history after each step. |
| `packages/primitives/src/internal-mask.ts`, `packages/primitives/src/internal-mask-field.ts` | The slots of a mask and the state of a field, which the kernel and the primitive read. |
| `packages/primitives/src/create-mask.ts`: `createMask` | The primitive that steps the kernel, which the browser replay drives. |
| `formal/mask` | The models, their chart setups and their views. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/create-mask.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of both graphs. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-mask
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/mask/MaskEdit.tla.ts` and `node scripts/check-model-guards.ts formal/mask/MaskHistory.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- An erased selection loses only its own characters, and a caret loses one at most.
- A typed character stands right before the caret, and one that no slot from the caret on takes changes nothing.
- Backspace over a literal takes the character before it.
- An arrow steps over the literals between two slots.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- `MaskEdit` has a mask of a literal, a slot for one character, a literal and a slot for either of two, so a character can pass over the first slot. `MaskHistory` has two slots and no literal, and keeps two changes, so it never erases from a complete value.
- The browser replay dispatches the key, input and paste events. The arrow keys are real ones, since the browser moves the caret for some of them.

## What this does not check

- A blur of a field that is `readOnly`, `disabled` or being removed, and a mask that changes during a composition, which the contracts of `packages/primitives/spec/createMask.ts` hold.
- A `modify`, an optional slot, a pasted literal, `setValue`, a mask that changes and the limit of 100 changes, which the contracts of `packages/primitives/spec/createMask.ts` hold.
- Composition from a real input method on each system. The playground's test composes through the browser's own protocol in Chromium only.
