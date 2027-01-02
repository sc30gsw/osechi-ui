# Date input

`DateInput` of `@osechi/dates` is a text input to type a date in, with a calendar under it to pick one from.

## Sub-features

- `date-input-type`: a text that names a date is taken while it is typed, and the calendar turns to its month. Any other text asks for nothing.
- `date-input-leave`: the date is written again when the input loses focus. With `fixOnBlur` off the text stays.
- `date-input-pick`: a pressed day or a preset is written, closes the calendar and leaves the focus in the input.
- `date-input-empty`: the clear button, an empty text or the picked day empties an input that can be empty.
- `date-input-words`: the app writes the date and reads the text in its own words.
- `date-input-time`: a typed time is kept.
- `date-input-form`: a form sends the date under the name of the input.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `DateInput` section below the picker inputs.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Type a date.** `apps/playground/tests/date-input.e2e.ts` drives "a typed date turns the calendar to its month, a text without one is replaced when it is left, and the form sends the date".
- **Pick a day.** `apps/playground/tests/date-input.e2e.ts` drives "a picked day is written and leaves the focus in the input, Escape closes the calendar, and the clear button empties it".
- **Words of the app, presets and times.** `apps/playground/tests/date-input.e2e.ts` drives "the app writes and reads the text itself, a preset is one press, and a time is kept".

## Gotchas

- Tab does not reach the days, because the text keeps the focus: type the date, or press a day.
- What the format does not read, the browser may: `April` alone is a date in April 2001 in Chromium.
