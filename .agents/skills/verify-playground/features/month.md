# Month

A `Month` of `@osechi/dates` renders the days of one month as a table of `Day`s under the names of the weekdays. The app holds the selection and gives it back through `getDayProps`.

## Sub-features

- `month-settings`: each setting of the month changes its days, its weekdays or its size when switched on, and gives them back when switched off.
- `month-provider`: the locale, the first day of the week and `consistentWeeks` of a `DatesProvider` reach the month without a remount, and a selection stays.
- `month-tab-stop`: one day is in the tab order, the selected one before today and today before the first enabled one. The server knows no today, so the stop moves after hydration and at midnight.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Month` section below `Weekdays`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Settings.** Switch each checkbox of the two groups on and off. `apps/playground/tests/month.e2e.ts` drives one test for each, such as "minDate of Month changes the month when it is switched on, and gives it back when it is switched off".
- **Selection.** Press 14 January, then press Tab from the last checkbox. `apps/playground/tests/month.e2e.ts` drives "a press selects a day, and Tab then goes to it".
- **Selection under a provider that changes.** Press 14 January, then switch on `locale ja` and `firstDayOfWeek 0`. `apps/playground/tests/month.e2e.ts` drives "a selected day stays selected when the settings of its DatesProvider change".
- **The tab stop with scripts off.** `apps/playground/tests/month.test.ts` drives "the server puts the first day of the month's table in the tab order, whatever its clock says".
- **The tab stop after hydration and at midnight.** Open the page in Tokyo a minute before midnight and let the clock run. `apps/playground/tests/month.test.ts` drives "hydration moves the tab stop to the reader's today, and midnight moves it on".

## Gotchas

- A month always has six weeks. The checkbox `consistentWeeks false` leaves only those that hold a day of the month.
- Today depends on the clock and the time zone of the browser. `month.e2e.ts` reads the machine's clock, and its month, January 2026, holds no today since then.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `Month`.
