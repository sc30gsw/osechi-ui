# TimePicker

A `TimePicker` of `@osechi/dates` takes a time through one field for each of its parts, with an optional dropdown of times to press.

## Sub-features

- `time-picker-fields`: a picker whose time the app holds. Typing, the arrow keys, Backspace and the clear button change it.
- `time-picker-settings`: each switch changes one prop of that picker: the clock, the seconds, the limits, the dropdown and its states.
- `time-picker-dropdown`: the lists and the presets that open with the focus.
- `time-picker-form`: a picker in a form, a duration, and one whose size and clock come from `OsechiProvider`.
- `time-picker-choices`: a section of its own, with one picker for each choice: a dropdown that the app opens, its position and width, presets from a range and in groups, steps, day periods, pasted text, placeholders, the right section, the digits of a duration, lists from the last time to the first, fields that the app moves the focus to, and a picker in a Modal.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimePicker` section below the `TimeInput` section. The `TimePicker choices` section is above it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Fields.** `apps/playground/tests/time-picker.e2e.ts` drives "a time is typed through its fields, stepped and cleared, and the app hears each one".
- **Settings.** `apps/playground/tests/time-picker.e2e.ts` drives "the clock, the seconds, the limits and the states of a picker follow the app".
- **Dropdown.** `apps/playground/tests/time-picker.e2e.ts` drives "a dropdown opens with the focus and gives the time by presses, from its lists or its presets".
- **Form, duration and theme.** `apps/playground/tests/time-picker.e2e.ts` drives "a form sends the time, a duration passes 24 hours, and the app's theme sets the clock".
- **Choices.** `apps/playground/tests/time-picker-choices.e2e.ts` drives "the app opens a dropdown with its own button, puts it above, and makes it as wide as the fields", "presets come from a range or in groups", "the steps, day periods, placeholders, pasted text and right section follow their props", "the lists run from the last time to the first, in the height and with the scroll bar that the app asks for", "the app moves the focus to each field, gives it a title and hears when the picker is entered and left" and "one Escape closes the lists of a picker in a Modal, and the next one closes the Modal".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to set `Meeting time`, then a time past a limit, and then to clear it. `apps/playground/tests/dev/agent-times.e2e.ts` drives "fills a TimePicker, is told that a time past the limit did not go in, and clears it".

## Gotchas

- The dropdowns of the `TimePicker` section are in portals outside it. The choices section holds its own portal.
- Only the hours are a tab stop. The arrow keys reach the other fields.
