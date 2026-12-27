# Date functions

`@osechi/dates` exports functions that read, write and compare dates and times. The section gives them what its fields hold and shows each answer.

## Sub-features

- `date-functions-answers`: each function answers for the dates and times of the fields, and answers again when one changes.
- `date-functions-today`: a button asks `getDefaultClampedDate` for today, kept in the two bounds.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Date functions` section below `Weekdays`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Every answer.** Change the fields one by one. `apps/playground/tests/date-functions.e2e.ts` drives "each function answers for the dates and times given, and answers again when one changes".
- **Today.** Give an earliest date in the future and press "Ask getDefaultClampedDate". The same test drives it.

## Gotchas

- `getDefaultClampedDate` reads the clock of the machine, so the section asks it only on a press, after hydration.
