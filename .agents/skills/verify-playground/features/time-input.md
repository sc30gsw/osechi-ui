# TimeInput

A `TimeInput` of `@osechi/dates` is the browser's own `<input type="time">` in an `Input`, with an earliest and a latest time.

## Sub-features

- `time-input-live`: an input whose time the app holds. Each switch changes one prop of it.
- `time-input-limits`: a time before the earliest or after the latest one turns into that limit when the input is left, and the app hears of it.
- `time-input-first-time`: an input with a `defaultValue`, in a form with a reset button.
- `time-input-picker`: an input with a clock button that opens the browser's own picker.
- `time-input-theme`: an input whose size and seconds come from `OsechiProvider`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimeInput` section below the days.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/time-input.e2e.ts` drives "a typed time reaches the app, a time outside the limits turns into the limit when the input is left, and each setting changes the input".
- **First time, reset and theme.** `apps/playground/tests/time-input.e2e.ts` drives "a form reset brings the first time back, and the app's theme gives the size and the seconds".
- **The browser's picker.** `apps/playground/tests/time-input.e2e.ts` drives "a clock button in the right section opens the browser's own picker".

## Gotchas

- The browser writes the fields in its own language, so one shows `AM` and another does not. A drive reads the value, which is always `HH:mm` or `HH:mm:ss`.
- Playwright's WebKit on Linux has no picker for a time: `showPicker()` raises nothing there, and nothing opens.
- Only Chromium and WebKit let a page style the field that has the focus. Firefox shows its own colour there.
