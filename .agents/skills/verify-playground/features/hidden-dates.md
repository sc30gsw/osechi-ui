# HiddenDatesInput

A `HiddenDatesInput` of `@osechi/dates` is an `<input type="hidden">` that sends picked dates with a form.

## Sub-features

- `hidden-dates-types`: one date, several dates, a range, and a range with no end yet, each under its name.
- `hidden-dates-form`: the inputs stand outside of the form and belong to it through `form`.
- `hidden-dates-time`: a checkbox adds the time to each date.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `HiddenDatesInput` section below the lists of dates.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Without and with the time.** `apps/playground/tests/hidden-dates.e2e.ts` drives "a form sends one date, several dates and a range as text, with their times when asked".

## Gotchas

- The inputs are never seen. A drive reads the list below the form, which holds what the form sent.
