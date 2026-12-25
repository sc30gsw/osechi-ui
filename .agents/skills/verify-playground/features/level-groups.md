# LevelsGroup, MonthLevelGroup, YearLevelGroup, QuarterLevelGroup and DecadeLevelGroup

`MonthLevelGroup`, `YearLevelGroup`, `QuarterLevelGroup` and `DecadeLevelGroup` of `@osechi/dates` show levels of consecutive pages side by side and move the focus among them by the keyboard. `LevelsGroup` lays out levels that the app renders itself.

## Sub-features

- `level-groups-turn`: two months stand side by side, one arrow at each end, and turn together.
- `level-groups-keys`: the arrow keys, Home, End, Page Up and Page Down move the focus across the months, and turn the page past the first or the last one.
- `level-groups-no-handler`: a group whose app turns no page keeps the focus at its last day.
- `level-groups-settings`: each setting changes all four groups, and gives them back.
- `level-groups-consumer-style`: the app's class and a style prop win over the look of a `LevelsGroup`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Groups of levels` section below `MonthLevel, YearLevel and DecadeLevel`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Turning.** Press 20 April in the second month, then the right and the left arrow. `apps/playground/tests/level-groups.e2e.ts` drives "two months stand side by side, one arrow at each end, and turn together".
- **Keys.** Focus 31 March and press the right arrow, Page Down, the up arrow, End, Home and Page Up. `apps/playground/tests/level-groups.e2e.ts` drives "the arrow keys cross from one month to the next and turn the page past the last one".
- **No handler.** Focus 3 May, the last day shown, in the group that never turns and press the right arrow. `apps/playground/tests/level-groups.e2e.ts` drives "a group whose app turns no page keeps the focus at its last day".
- **The app's own style.** Read the background, the padding and the gap of the `LevelsGroup`. `apps/playground/tests/level-groups.e2e.ts` drives "a LevelsGroup lays out the page's own levels, and the app's class and style prop win".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/level-groups.e2e.ts` drives one test for each, such as "size lg changes all four groups when it is switched on, and gives them back when it is switched off".

## Gotchas

- A group keeps no date. A key past the last page calls `onNext`, and the focus moves once the app has turned the page.
- Page Up and Page Down count from the page that draws the day: on 1 May drawn at the end of April, Page Down shows May and the focus stays on 1 May.
- An `onKeyDown` of the app on a day or a control stops the group's key with `preventDefault()`.
- Two months can both show a day of the week they share, so a test takes the first button of that name.
- `packages/core/tests/level-group-focus.browser.test.tsx` holds the walks that turn pages, and what a slow, absent or changing app does to the focus.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of the five components.
