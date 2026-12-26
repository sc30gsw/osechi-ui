# TimePicker

A `TimePicker` of `@osechi/dates` takes a time through one field for each of its parts, with an optional dropdown of times to press.

## Sub-features

- `time-picker-fields`: a picker whose time the app holds. Typing, the arrow keys, Backspace and the clear button change it.
- `time-picker-settings`: each switch changes one prop of that picker: the clock, the seconds, the limits, the dropdown and its states.
- `time-picker-dropdown`: the lists and the presets that open with the focus.
- `time-picker-form`: a picker in a form, a duration, and one whose size and clock come from `OsechiProvider`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimePicker` section below the `TimeInput` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Fields.** `apps/playground/tests/time-picker.e2e.ts` drives "a time is typed through its fields, stepped and cleared, and the app hears each one".
- **Settings.** `apps/playground/tests/time-picker.e2e.ts` drives "the clock, the seconds, the limits and the states of a picker follow the app".
- **Dropdown.** `apps/playground/tests/time-picker.e2e.ts` drives "a dropdown opens with the focus and gives the time by presses, from its lists or its presets".
- **Form, duration and theme.** `apps/playground/tests/time-picker.e2e.ts` drives "a form sends the time, a duration passes 24 hours, and the app's theme sets the clock".

## Gotchas

- The dropdown is in a portal, outside the section.
- Only the hours are a tab stop. The arrow keys reach the other fields.
