---
name: verify-formal-date-input
description: Model-checks with TLC, on a hand-written TLA+ model, what a DateInput asks for as a person types, picks, clears and leaves, which text it shows, and when its dropdown opens and closes, with fixOnBlur on and off, with and without a way to empty it, and with a value and an open state that the input or the app holds, and replays every step of the model's state graph against the kernel in packages/dates/src/internal-date-input-states.ts. Use when a change edits packages/dates/src/internal-date-input-states.ts, formal/date-input, tests/formal-date-input-differential.test.ts or tests/support/formal-date-input-successors.ts.
---

# Verify formal date input

## The promise

A typed text that names a date is asked for at once. A text that names no date stays in the input and asks for nothing. An emptied text asks for no date when the input can be empty. The typed text stays as typed until the person leaves the input, picks a date or presses the clear button, or until a value comes from elsewhere. With `fixOnBlur`, leaving the input shows the value in its format again. A value or an open state that the app holds changes only when the app changes it.

`formal/date-input/DateInput.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `DateInput.cfg`. The model restates the kernel in `packages/dates/src/internal-date-input-states.ts`. `tests/formal-date-input-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dates/src/internal-date-input-states.ts`: `dateInputAfter`, `textBeside` | The pure kernel: the value, the text and the open state that each event asks for, and when a value from elsewhere drops the text. |
| `formal/date-input` | The model `DateInput.tla` with its `.cfg`, its chart setup `DateInput.chart.ts` and its view `DateInput.view.ts`. |
| `tests/formal-date-input-differential.test.ts`, `tests/support/formal-date-input-successors.ts` | The kernel replay, and the number of states pinned, 606. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-date-input
```

## What holds

- A text that names a date is the value of an input that holds its own.
- Leaving an input with `fixOnBlur` drops the typed text.
- A text is kept while it is typed.
- A text that names no date asks for nothing.
- Only an input that can be empty asks for no date.
- A value from elsewhere replaces the text, unless it is the date the text names.
- A value and an open state that the app holds change only from outside.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Two dates, an empty text and one text that names no date.

## What this does not check

- The component. The replay calls the kernel alone, and restates by hand who holds the value. `packages/core/tests/date-input.browser.test.tsx` and `apps/playground/tests/date-input.e2e.ts` type in the component.
- Which date a text names. `packages/dates/tests/internal-typed-date.test.ts` holds that.
- The focus, the Tab key and the Space key.
