# CalendarHeader

A `CalendarHeader` of `@osechi/dates` renders the label of a calendar page between two arrows that turn it, and tells the app when one of the three is pressed.

## Sub-features

- `calendar-header-turn`: an arrow turns the page, the left one is disabled on the first page, and a press on the label goes to the level above.
- `calendar-header-keyboard`: Tab goes from the left arrow to the label and to the right arrow, and Enter on that arrow turns the page.
- `calendar-header-consumer-style`: the app's class on a part and a style prop win over the look of the header.
- `calendar-header-direction`: from right to left the arrows change sides and point the other way.
- `calendar-header-settings`: each setting changes the controls, their attributes or their sizes when switched on, and gives them back when switched off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `CalendarHeader` section below `Weekdays`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Turning the page.** Press the right arrow, then the left one twice, then the label. `apps/playground/tests/calendar-header.e2e.ts` drives "the arrows turn the month of an element label whose press handler a condition picks, and a press on it goes up to the year".
- **Keyboard.** Tab from the left arrow to the right one and press Enter. `apps/playground/tests/calendar-header.e2e.ts` drives "the keyboard reaches the arrows and the label, and turns the month".
- **The app's own style.** Read the padding of the header and the background of its label. `apps/playground/tests/calendar-header.e2e.ts` drives "the app's own class on a part and a style prop win over the look of a CalendarHeader".
- **Right to left.** Read where the arrows stand and point. `apps/playground/tests/calendar-header.e2e.ts` drives "from right to left the previous arrow stands and points to the right".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/calendar-header.e2e.ts` drives one test for each setting, such as "size lg changes the sizes of a CalendarHeader when it is switched on, and gives them back when it is switched off".

## Gotchas

- The header keeps no date and no level. The app gives it `label` and decides what a press does.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `CalendarHeader`.
