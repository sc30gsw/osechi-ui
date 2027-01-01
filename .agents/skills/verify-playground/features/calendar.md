# Calendar

`Calendar` of `@osechi/dates` shows the days of a month, the months of a year or the years of a decade, and goes from one level to another. It keeps its level and its page, or the app holds them.

## Sub-features

- `calendar-levels`: a label goes one level up, a year or a month goes one level down, and the focus goes along.
- `calendar-year-keys`: Ctrl with the up and the down arrow goes a year away, with Shift too ten years, Shift with Page Up and Page Down a year from a day, and y shows the months. A year key stops at the first and at the last allowed date.
- `calendar-held-page`: an app that holds the page gets each request and can refuse it.
- `calendar-controller`: buttons outside turn a calendar and change its level through `createCalendar`.
- `calendar-native-selects`: a month and a year are chosen from native selects, within the bounds.
- `calendar-today`: with no date the first page is that of the reader's own today once the page is hydrated.
- `calendar-consumer-style`: the app's class and a style prop win over the look of the calendar.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Calendar` section below `CalendarHeader`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Levels.** Press the label twice, 2024, and February by the keyboard, then a day. `apps/playground/tests/calendar.e2e.ts` drives "a calendar goes up from the days to the years and down to a day, and the focus goes along".
- **Year keys.** Focus a day and press each year key and y. `apps/playground/tests/calendar.e2e.ts` drives "the year keys go a year and ten years away, stop at the last date and y shows the months".
- **The app holds the page.** Turn the page, let the app refuse, and press again. `apps/playground/tests/calendar.e2e.ts` drives "an app that holds the page gets each request and can refuse it".
- **Buttons outside.** Press the buttons above the calendar, at the days and at the months. `apps/playground/tests/calendar.e2e.ts` drives "buttons outside turn a calendar and change its level, and the app reads what it shows".
- **Native selects.** Choose November, then 2028. `apps/playground/tests/calendar.e2e.ts` drives "a month and a year are chosen from native selects, within the bounds".
- **Today.** Open the page with a clock years ahead of the server's. `apps/playground/tests/calendar.test.ts` drives "a calendar without a date shows the reader's month once hydrated, whatever month the server rendered".
- **The app's own style.** Read the background and the padding of the calendar. `apps/playground/tests/calendar.e2e.ts` drives "the app's class and style prop win over the look of the calendar".

## Gotchas

- Without `date` and `defaultDate` the first page is that of today, so a test gives one.
- The year keys work only while the focus is in the calendar.
- With no year selected, the years open with the focus on the current year when it is among them and enabled, so a test that reads it opens its page on a fixed day with `openedOn` from `apps/playground/tests/support/e2e-playground.ts`.
- `verify-formal-calendar` holds the level, the date and the focus after every step of the model.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look.
