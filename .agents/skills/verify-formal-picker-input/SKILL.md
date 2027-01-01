---
name: verify-formal-picker-input
description: Model-checks with tla-ts, on a hand-written TypeScript model, what a date picker input asks for and when its dropdown opens and closes, for one date, several dates and a range, with a submit button or none, with closeOnChange on and off, and with a value and an open state that the input or the app holds, and replays every step of the model's state graph against the kernel in packages/dates/src/internal-picker-input-states.ts. Use when a change edits packages/dates/src/internal-picker-input-states.ts, formal/picker-input, tests/formal-picker-input-differential.test.ts or tests/support/formal-picker-input-successors.ts.
---

# Verify formal picker input

## The promise

A choice in the dropdown is asked for at once. With a submit button it stays a draft instead, and only the button asks for it. The button does nothing while a range has a start and no end. With `closeOnChange`, one date or a whole range closes the dropdown, and several dates never do. A dropdown that closes on half a range asks for an empty one. A value or an open state that the app holds changes only when the app changes it.

`formal/picker-input/PickerInput.tla.ts` is the hand-written specification of that behaviour, in TypeScript. tla-ts checks every rule that it exports. The model restates the kernel in `packages/dates/src/internal-picker-input-states.ts`. `tests/formal-picker-input-differential.test.ts` ties the two: from every state that tla-ts reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dates/src/internal-picker-input-states.ts`: `pickerInputAfter`, `askedAtClose`, `isSameSelection`, `isEmptySelection` | The pure kernel: the value, the draft and the open state that each event asks for, the empty range a close asks for, and when there is a value to clear. |
| `formal/picker-input` | The model `PickerInput.tla.ts`, its chart setup `PickerInput.chart.ts`, which also pins how many states and steps it reaches, and its view `PickerInput.view.ts`. |
| `tests/formal-picker-input-differential.test.ts`, `tests/support/formal-picker-input-successors.ts` | The kernel replay. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-picker-input
```

## What holds

- A closed dropdown holds no draft, and only an open one with a submit button does.
- A draft asks for nothing.
- An input that holds its own value takes the last value it asked for.
- An input that holds its own value keeps no half range when it closes.
- The submit button never asks for half a range.
- Several dates keep the dropdown open.

## Assumptions

- tla-ts as `scripts/formal/tlc.ts` runs it.
- Three values for each type, among them an empty one, and for a range one with no end.

## What this does not check

- A picker input component. The replay calls the kernel alone, and restates by hand when a draft starts again and who holds the value. `packages/dates/src/internal-picker-input-value.ts` does both, and `apps/playground/tests/picker-inputs.e2e.ts` presses the components.
- Which date a press in the calendar chooses. `verify-formal-dates-selection` holds that.
- How a value is written in the input, and the focus as the dropdown opens and closes.
