# Day

A `Day` of `@osechi/dates` renders one day of a calendar as a button that shows its number and can be selected, part of a range or only shown.

## Sub-features

- `day-press`: a press selects the day, `aria-pressed` says so, and a second press clears it.
- `day-today`: the reader's own date is marked after hydration, the mark moves at midnight, and the server marks none.
- `day-theme`: the size and the root class that `OsechiProvider` gives `Day` reach it from the core library.
- `day-consumer-style`: the app's class and a style prop win over the look of the day.
- `day-settings`: each setting of a day changes its look when switched on, and gives it back when switched off.
- `day-range`: a range squares its inner ends in the reading direction.
- `day-render`: the app draws the content of a day in place of its number.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Day` section below `TextInput`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Selection.** Press the first day twice. `apps/playground/tests/day.e2e.ts` drives "a press selects a Day and tells it to assistive technology, and a second press clears it".
- **The app's own style.** Read the background and the padding of the third day. `apps/playground/tests/day.e2e.ts` drives "the app's own class and a style prop win over the look of a Day".
- **Content of the app's own.** Read the day after the third. `apps/playground/tests/day.e2e.ts` drives "a Day shows what the app draws for its date in place of its number".
- **A range from right to left.** Read the corners of the three days of the range. `apps/playground/tests/day.e2e.ts` drives "a range read from right to left rounds the right corners of its first Day and the left corners of its last".
- **Settings.** Press "Go to today", then switch each checkbox on and off. `apps/playground/tests/day.e2e.ts` drives one test for each setting, such as "weekend changes the look of a Day when it is switched on, and gives the look back when it is switched off".
- **Today.** Open the page in Tokyo when it is still the day before in London. `apps/playground/tests/day.test.ts` drives "hydration marks the Day of the reader's own date, and no other".
- **Midnight.** Open the page a minute before midnight in Tokyo and let the clock run. `apps/playground/tests/day.test.ts` drives "the mark of today moves to the next Day at the reader's midnight, in a page that stays open".
- **The provider's theme.** Open the page with scripts on and off. `apps/playground/tests/day.test.ts` drives "a Day of the dates package takes the size and the root class that the core's provider gives it".

## Gotchas

- The day marked today depends on the clock and the time zone of the browser, so a drive sets both.
- `apps/playground/tests/library-load-order.test.ts` checks the look with the stylesheets of the two libraries linked in either order, on a page of its own.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `Day`.
