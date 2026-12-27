# MonthLevel, YearLevel, QuarterLevel and DecadeLevel

`MonthLevel`, `YearLevel`, `QuarterLevel` and `DecadeLevel` of `@osechi/dates` put a `CalendarHeader` above the days of a month, the months or quarters of a year, or the years of a decade.

## Sub-features

- `date-levels-browse`: a press on the label goes from a month to its year and to its ten years, and a press on a year and a month comes back down.
- `date-levels-locale`: a change of the provider's locale renames the label and the table at once.
- `date-levels-settings`: each setting changes all four levels, and gives them back.
- `date-levels-formats`: the formats of the label and of the list write both longer, and give them back.
- `date-levels-consumer-style`: the app's class on a part of the header and a style prop win over the look of a level.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `MonthLevel, YearLevel and DecadeLevel` section below `CalendarHeader`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Browsing.** Turn to April, press its 20th, then the label twice, then 2028 and Jun. `apps/playground/tests/date-levels.e2e.ts` drives "the label goes up from a month to its year and its ten years, and a press on a year and a month comes back down".
- **Locale.** Switch "In Japanese" on and off. `apps/playground/tests/date-levels.e2e.ts` drives "a change of the provider's locale renames the label and the table at once".
- **The app's own style.** Read the padding of a year and the background of its label. `apps/playground/tests/date-levels.e2e.ts` drives "the app's own class on a part of the header and a style prop win over the look of a YearLevel".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/date-levels.e2e.ts` drives one test for each, such as "size lg changes all four levels when it is switched on, and gives them back when it is switched off".
- **Formats.** Switch "Long labels" on and off. `apps/playground/tests/date-levels.e2e.ts` drives "the formats of the label and of the list write both longer when they are switched on, and give them back when they are switched off".

## Gotchas

- A level keeps no date. The app gives it the date and decides what a press does.
- The arrow keys do not move the focus in a level on its own.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of the four levels.
