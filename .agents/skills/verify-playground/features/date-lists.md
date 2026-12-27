# MonthsList, QuartersList and YearsList

`MonthsList`, `QuartersList` and `YearsList` of `@osechi/dates` render the months or quarters of a year, or the years of a decade, as a table of `PickerControl`s whose props the app gives by date.

## Sub-features

- `date-lists-press`: a press selects a control, hands its first day to the app and makes it the tab stop.
- `date-lists-page`: another year or decade writes its labels on the same buttons.
- `date-lists-locale`: a change of the provider's locale renames the months at once.
- `date-lists-format`: `monthsListFormat`, `quartersListFormat` and `yearsListFormat` change how each list writes its labels.
- `date-lists-bounds`: `minDate` and `maxDate` disable what lies outside them.
- `date-lists-tab-stop`: the server puts the first control in the tab order, and hydration moves the tab stop to the reader's own month, quarter and year.
- `date-lists-settings`: `size`, `fullWidth` and `withCellSpacing` change the box of each list, and give it back.
- `date-lists-consumer-style`: the app's class and a style prop win over the look of a list.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `MonthsList, QuartersList and YearsList` section below `PickerControl`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Selection.** Press March, the third quarter and 2024. `apps/playground/tests/date-lists.e2e.ts` drives one test for each list, such as "a press on Mar of the MonthsList selects it, hands its first day to the app and makes it the tab stop".
- **Another page.** Press "Ten years later". `apps/playground/tests/date-lists.e2e.ts` drives "another page writes its labels on the same buttons, and drops a selection of the page before".
- **Locale.** Switch "In Japanese" on and off. `apps/playground/tests/date-lists.e2e.ts` drives "a change of the provider's locale renames the months at once".
- **Format.** Switch "Long labels" on and off. `apps/playground/tests/date-lists.e2e.ts` drives one test for each list, such as "the format of the MonthsList writes Mar as March on the same button, and gives it back when it is taken away".
- **Bounds.** Switch "minDate and maxDate" on. `apps/playground/tests/date-lists.e2e.ts` drives "minDate and maxDate disable what lies outside them, up to the month, the quarter and the year that hold them".
- **Settings.** Switch each other checkbox on and off. `apps/playground/tests/date-lists.e2e.ts` drives one test for each, such as "size lg changes the box of each list when it is switched on, and gives it back when it is switched off".
- **The app's own style.** Read the background and the margin of the last list. `apps/playground/tests/date-lists.e2e.ts` drives "the app's own class and a style prop win over the look of a QuartersList".
- **Tab stop.** Open the page in Tokyo with scripts off, then on. `apps/playground/tests/date-lists.test.ts` drives "hydration moves the tab stop of each date list to the month, quarter and year of the reader's own day".

## Gotchas

- The tab stop depends on the clock and the time zone of the browser, so a drive sets both.
- The arrow keys do not move the focus in a list on its own.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of the three lists.
