# TimeValue

`TimeValue` of `@osechi/dates` writes one time as text, with no element around it.

## Sub-features

- `time-value-settings`: a time is written on a 24-hour or a 12-hour clock, with other day periods, with its seconds, and from a `Date`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TimeValue` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Settings.** Switch each checkbox on and off, and read the time above them. `apps/playground/tests/time-value.e2e.ts` drives one test for each setting, such as "12-hour clock writes the time as 6:30 PM when it is switched on, and as before when it is switched off".

## Gotchas

- `TimeValue` has no element, so a test reads the text of the element that holds it.
- `verify-component-spec` holds its props.
