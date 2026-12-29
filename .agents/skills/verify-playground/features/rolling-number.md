# RollingNumber

A `RollingNumber` shows a number, and rolls each digit that differs to its new place when the number changes.

## Sub-features

- `rolling-number-roll`: the digits roll up when the amount grows and down when it shrinks, and a digit that is no longer needed goes away.
- `rolling-number-format`: the decimals, the currency and the separators change with the settings.
- `rolling-number-motion`: the time and the easing of a change follow their props.
- `rolling-number-read`: the number is an image with a name, or a status that is read again after each change.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `RollingNumber` section. The first row of buttons changes the balance, and the second changes the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Changes and settings.** Press each button and read the number. `apps/playground/tests/rolling-number.e2e.ts` drives "rolls up and down as the user pays in and takes out, and follows each setting".

## Gotchas

- Every digit holds the text of a whole strip of digits, so `textContent` of the root is not the number. Read its `aria-label`, or the `copyValue` part when it is a status.
- `verify-component-spec` holds each prop, and `packages/core/tests/rolling-number.test.ts` holds the texts and the turns for generated numbers. This drive proves the change on the hydrated page.
