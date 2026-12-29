# Date pickers

`DatePicker`, `MonthPicker`, `QuarterPicker`, `WeekPicker` and `YearPicker` of `@osechi/dates` are a calendar that holds what is picked: one date, several dates or a range. The app can hold the value, and can list ready values beside the calendar.

## Sub-features

- `date-pickers-one`: a press picks a day, a week, a month, a quarter or a year in place of the one before. With `allowDeselect` a second press takes it back.
- `date-pickers-several`: a press adds a date, and a second press takes it out.
- `date-pickers-range`: the first press is the start and the second the end, in either order. While the pointer moves, the range up to it is shown.
- `date-pickers-single-date-range`: a second press on the start takes it back, or makes a range of one date with `allowSingleDateInRange`.
- `date-pickers-presets`: one press picks a ready value and turns to it. Tab reaches one, and the arrows the others.
- `date-pickers-held-value`: an app that holds the value gets each request.
- `date-pickers-consumer-style`: the app's class and a style prop win over the look of the picker.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `DatePicker, MonthPicker, QuarterPicker, WeekPicker and YearPicker` section below `Calendar`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **One day.** Press 12 March, go on by the keyboard, and go one level up. `apps/playground/tests/date-pickers.e2e.ts` drives "a press picks a day in place of the one before, and the months mark its month".
- **Several days.** Press two days, then one of them again. `apps/playground/tests/date-pickers.e2e.ts` drives "a press adds a day to several, and a second press takes it out".
- **A range.** Press a day, move the pointer over days on and off, and press another. `apps/playground/tests/date-pickers.e2e.ts` drives "a range shows where it would end while the pointer moves, but not on a day that is off".
- **A range of one day.** Press a day twice with the setting off, then on. `apps/playground/tests/date-pickers.e2e.ts` drives "a second press on the start of a range takes it back, and is a range of one day once the app allows it".
- **Ready ranges.** Press one, then move with ArrowDown and press Enter. `apps/playground/tests/date-pickers.e2e.ts` drives "a ready range is picked with one press and shown, and the arrows move among the ready ranges".
- **The app holds the day.** Press the picked day with the setting off, then on. `apps/playground/tests/date-pickers.e2e.ts` drives "a picker whose day the app holds takes the day back only when it may".
- **Quarters.** Point at one, press it, then press another. `apps/playground/tests/date-pickers.e2e.ts` drives "quarters are added one by one, and one that is off is not" and "a picker that starts at the years goes on to the quarters of the year that is pressed".
- **Weeks.** Press a day, point at the number of another week and press it, then go on by the keyboard. `apps/playground/tests/date-pickers.e2e.ts` drives "a press on a day or on the number of a week picks the week, and the arrows move among the weeks".
- **Months and years.** Pick a range of months backwards, then a year. `apps/playground/tests/date-pickers.e2e.ts` drives "months are picked from and to, and a year goes on to no months".
- **The app's own style.** Read the background and the padding of the picker. `apps/playground/tests/date-pickers.e2e.ts` drives "the app's class and a style prop win over the look of a picker".

## Gotchas

- `verify-formal-dates-selection` holds what each press asks for, for every type.
- A picker without `date` and `defaultDate` starts at the page of today, so a test gives one.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look.
