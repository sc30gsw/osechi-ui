---
name: verify-formal-pin-focus
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/pin-focus-states.ts, which cell of a PinInput the commands of createPinInput move the focus to, and what focusedIndex tells, as the user presses and leaves the cells, the number of cells changes and a PinInput gets or loses the controller, and replays every step of the model's state graph against the built createPinInput and PinInput in the browser. Use when a change edits createPinInput, packages/core/src/create-pin-input.ts, packages/core/src/create-pin-board.ts, packages/core/src/pin-focus-states.ts, formal/pin-focus or packages/core/tests/pin-focus-model.browser.test.tsx.
---

# Verify formal pin focus

## The promise

`focusedIndex` tells the cell that has the focus on the page, and -1 when none has it or no `PinInput` shows the code. `focusNext` and `focusPrevious` start from the cell that has the focus or had it last, so a button that took the focus still moves from there. Before any cell had it, they go to the first and to the last cell. They stop at both ends.

`formal/pin-focus/PinFocus.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/pin-focus-states.ts`, through which `createPinInput` decides where to go, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/pin-focus-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a `PinInput` that `createPinInput` drives, and compares `focusedIndex` and the focused input.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/pin-focus-states.ts` | The pure kernel: the cell with the focus, the one that had it last, and the cell a command goes to. |
| `packages/core/src/create-pin-input.ts`: `createPinInput`, `packages/core/src/create-pin-board.ts`: `createPinBoard` | The commands and the memory of the focus, which the browser replay drives. |
| `formal/pin-focus` | The model `PinFocus.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts and the states its `.chart.ts` gives. |
| `packages/core/tests/pin-focus-model.browser.test.tsx` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-pin-focus
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/pin-focus/PinFocus.tla.ts` too.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- One to three cells, and one `PinInput` for the controller at a time.

## What this does not check

- The characters of the cells and when a code completes, which `verify-formal-pin-input` checks.
- `setValue`, `setFieldValue` and `clear`, which the entries of `createPinInput` in `verify-component-spec` check.
