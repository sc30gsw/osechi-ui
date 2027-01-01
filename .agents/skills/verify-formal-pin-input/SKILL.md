---
name: verify-formal-pin-input
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/pin-input-states.ts, what the cells of one PinInput show, which one has the focus and when a code is told complete, as its user types, deletes, moves and pastes, its app takes, refuses or writes the code, its form is reset and it leaves the page, and replays every step of the model's state graph against the built PinInput in the browser. Use when a change edits PinInput, packages/core/src/PinInput.tsx, packages/core/src/pin-input-states.ts, packages/core/src/create-pin-board.ts, packages/core/src/create-pin-cells.ts, packages/core/src/create-pin-fields.ts, packages/core/src/pin-input-cell.tsx, formal/pin-input or packages/core/tests/pin-input-model.browser.test.tsx.
---

# Verify formal pin input

## The promise

The cells of a `PinInput` show the code. While the app holds the code, a change it refuses is undone, and a cell emptied before a filled one stays empty in one it takes. A code is told complete once, when its last empty cell is filled, and again only after a cell was empty; a code that was full from the start is told at its first replaced character. A typed character changes its own cell alone, however fast it follows the last one. Typing, Backspace, the arrows and a paste move the focus between the cells, and never out of them. A form reset leaves the code as it is. A `PinInput` that has left the page writes nothing.

When this breaks, the form sends a code the cells do not show, an app checks one code twice or never, or the focus is lost in the middle of a code.

`formal/pin-input/PinInput.tla.ts` is the model of that behaviour: whether the app holds the code, the three cells, what they show, the one with the focus, whether a full code was asked for, and whether the last step told one complete. Its steps call the kernel in `packages/core/src/pin-input-states.ts`. So tla-ts checks the model's rules on the code that ships. `packages/core/tests/pin-input-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `PinInput`, once for states that differ only in whether the last step told a code complete, and fails when the model gives such states different steps.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/pin-input-states.ts` | The pure kernel: what a typed text, a key and a paste ask for, the cells of a code, and when a code completes. |
| `packages/core/src/create-pin-board.ts`: `createPinBoard` | It holds the code, asks the app and moves the focus. Only the browser replay covers it. |
| `packages/core/src/create-pin-cells.ts`: `createPinCells` | It turns the events of the cells into steps. Only the browser replay covers it. |
| `packages/core/src/create-pin-fields.ts`: `createPinFields` | It shows the cells again after a change the app refused, at the latest before the next key. Only the browser replay covers it. |
| `packages/core/src/pin-input-cell.tsx`: `PinInputCell`, `packages/core/src/PinInput.tsx`: `PinInput` | The events of a cell reach `createPinCells`. Only the browser replay covers it. |
| `formal/pin-input` | The model `PinInput.tla.ts`, its chart setup `PinInput.chart.ts` and its view `PinInput.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/pin-input-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-pin-input
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/pin-input/PinInput.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break that tla-ts reports is a rule of the model: when it is an invariant, a rule over one state, read its path with the statechart of the `tla` skill. The chart reports no other rule: read that path in the checker's output. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three cells, two characters the type takes and one it refuses. The model takes the type `"alphanumeric"`, and the page a pattern of its own: both take the two characters and refuse the third. A character is typed in place of the one a cell shows, or after it. One typed before it is left to the entries of `verify-component-spec`.
- Keys can follow each other before the cells show the code again. A press on another cell, a paste, a form reset and a press elsewhere come after it: in the code that is a task of its own after the event, so that every listener of the event sees the typed text first.
- The browser replay walks from step to step on one `PinInput` and starts again only after a step that leaves the page.

## What this does not check

- Composed text, `manageFocus`, `readOnly`, a `length` that changes and several characters put in one cell at once, which the `PinInput` entries of `verify-component-spec` check.
- Real keys, a real clipboard, a code typed before the page's script runs (`packages/core/tests/typed-early-step.test.ts` checks what is read from it), and a value from an async source, which `packages/core/tests/pin-input.browser.test.tsx` and `apps/playground/tests/pin-input.e2e.ts` check. The browser replay sends events from a script.
- A character typed while the app's update loads. The app of the model answers at once, but Solid holds a write until what it loads has arrived, and the `PinInput` then builds on the newest code and not on the one on the page. The same browser test types, refuses, corrects and drops characters there.
- An app that starts or stops holding the code while the `PinInput` is on the page.
