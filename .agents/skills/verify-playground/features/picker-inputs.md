# Picker inputs

`DatePickerInput`, `WeekPickerInput`, `MonthPickerInput`, `QuarterPickerInput` and `YearPickerInput` of `@osechi/dates` are a button that looks like an input, shows what is picked, and opens the picker of its period. `PickerInputBase` is the same button and dropdown around content of the app.

## Sub-features

- `picker-inputs-open`: a press or Enter opens the picker under the input, and Escape or a press outside closes it.
- `picker-inputs-one`: a picked date closes the picker and is written in the input.
- `picker-inputs-range`: a range closes once it has both ends. A close before that empties it. A ready range is taken with one press.
- `picker-inputs-modal`: in a modal the dates are taken with its button, and dropped when the modal closes without it.
- `picker-inputs-clear`: a button beside the input's right section empties it.
- `picker-inputs-controller`: the app opens, closes and turns the picker from outside.
- `picker-inputs-periods`: a week, a month, a quarter and a year are written in their own words.
- `picker-inputs-base`: the app draws the content, and holds the value and the dropdown.
- `picker-inputs-form`: a form sends each input that has a name.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `DatePickerInput, WeekPickerInput, MonthPickerInput and the others` section below the date pickers.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Pick and empty.** Press the input, a day, then the clear button. `apps/playground/tests/picker-inputs.e2e.ts` drives "a press opens the days, a picked day closes them and is written in the input, and the clear button empties it".
- **By the keyboard.** `apps/playground/tests/picker-inputs.e2e.ts` drives "the keyboard opens the days, picks one and comes back to the input, and Escape picks nothing".
- **Read only.** `apps/playground/tests/picker-inputs.e2e.ts` drives "a read-only input opens nothing, neither by a press nor from the app".
- **A range.** `apps/playground/tests/picker-inputs.e2e.ts` drives "a range closes once it has both ends, a range without an end is emptied, and a ready range is taken".
- **A modal.** `apps/playground/tests/picker-inputs.e2e.ts` drives "a modal takes the days with its button, in order, and drops them when it closes".
- **Other periods.** `apps/playground/tests/picker-inputs.e2e.ts` drives "weeks, months, quarters and years are picked from their inputs and opened by the app".
- **Content of the app and the form.** `apps/playground/tests/picker-inputs.e2e.ts` drives "an input with content of the app keeps its value, and the form sends every named input".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to set `Visit`, then to set it while it is read-only, and then to clear it. Ask it for both ends of `Stay`, then for one. `apps/playground/tests/dev/agent-dates.e2e.ts` drives "fills a DatePickerInput, is told that a read-only one did not change, and clears it" and "gives a range its two ends, and is told that one end alone did not go in".

## Gotchas

- The dropdown is drawn at the end of the page, not in the section. Look for the one `dialog` that has no `hidden`: a closed modal stays on the page.
- An input with no value starts the keyboard's focus on the header of the calendar, and one with a value on the picked date.
