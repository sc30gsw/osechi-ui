# MiniCalendar

A `MiniCalendar` of `@osechi/dates` shows a few days in a row between two arrows that turn them, and tells the app which day is pressed.

## Sub-features

- `mini-calendar-turn`: an arrow moves the row by the number of days shown, and a press on a day chooses it.
- `mini-calendar-keyboard`: Tab reaches the arrows and each day, and Enter and Space press them.
- `mini-calendar-limits`: the days past a limit are disabled, and so is the arrow that only leads further past it.
- `mini-calendar-direction`: from right to left the arrows change sides and point the other way.
- `mini-calendar-today`: with no date the row starts at the reader's own today once the page is hydrated, and limits given as a `Date` follow the reader's clock too.
- `mini-calendar-held`: the app keeps the first day, hears each turn, and can go back on its own.
- `mini-calendar-settings`: each setting changes the row when switched on, and gives it back when switched off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `MiniCalendar` section below the date header.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Turning and choosing.** Press a day, the right arrow, then the left one twice. `apps/playground/tests/mini-calendar.e2e.ts` drives "the arrows turn a week on and back, and a press on a day chooses it".
- **Keyboard.** Tab from the left arrow to the first day, press Space, then press Enter on the right arrow. `apps/playground/tests/mini-calendar.e2e.ts` drives "the keyboard reaches the arrows and each day, and Enter and Space press them".
- **Limits and the app's own class.** Turn the second row once and read its disabled days. `apps/playground/tests/mini-calendar.e2e.ts` drives "the limits disable the arrow and the days past them, and the app's own class wins over the look of the days".
- **Right to left.** Read where the arrows stand and point. `apps/playground/tests/mini-calendar.e2e.ts` drives "from right to left the previous arrow stands and points to the right".
- **Today.** Open the page with a clock years ahead of the server's. `apps/playground/tests/mini-calendar.test.ts` drives "the server renders its own today as the first day, and after hydration the reader's today takes its place and turns".
- **Limits read by the reader's clock.** Open the page with a clock and a time zone other than the server's. `apps/playground/tests/mini-calendar.test.ts` drives "a limit and a chosen day given as a Date are read by the reader's clock after hydration, where the first day is the server's".
- **A first day the app keeps.** Turn the row of three days on and back, then press "Back to the first day". `apps/playground/tests/mini-calendar.e2e.ts` drives "the app keeps the first day, hears each turn and can go back on its own".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/mini-calendar.e2e.ts` drives one test for each setting, such as "size xl changes a MiniCalendar when it is switched on, and gives it back when it is switched off".

## Gotchas

- The row keeps its own first day and no choice: the app gives it `value`.
- `packages/core/tests/mini-calendar-turns.browser.test.tsx` holds generated sequences of turns, presses and changes. `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `MiniCalendar`.
