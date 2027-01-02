# SwipeActions

A `SwipeActions` is a list whose rows show actions when they are pulled to a side. A full pull runs the main action.

## Sub-features

- `swipe-actions-pull`: a pull to the left shows `Mute` and `Delete`, and a pull to the right shows `Save`.
- `swipe-actions-press`: a press on the `⋯` button of an open row closes the row and opens no menu, and the row's link works once it is closed.
- `swipe-actions-full`: past most of the row `Delete` covers the other action, a pull back undoes that, and letting go takes the row out.
- `swipe-actions-press-removes`: a press on `Delete` takes the row out with the same motion as a full pull.
- `swipe-actions-keys`: on a row the left arrow shows the actions and focuses the first, and the focus goes to the next row after `Delete`.
- `swipe-actions-menu`: the `⋯` button of each row opens a menu with the same actions.
- `swipe-actions-disabled`: `Lock the first` keeps the first row closed.
- `swipe-actions-kept`: with `Keep every message` a row that is pulled all the way comes back.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `SwipeActions` section near the end of the page. Pull a row with the mouse or a finger.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each sub-feature in order.** `apps/playground/tests/swipe-actions.e2e.ts` drives "a pull shows the actions of a row, a full pull runs the main one, and the keys and a menu reach them too".

## Gotchas

- A button with a hidden action has no role in the page's tree, so a count of `Delete` buttons is the number of open rows.
- `verify-formal-swipe-actions` holds which row is open and where the focus is, and `verify-component-spec` holds right to left and reduced motion. This drive proves the pull of a real mouse on the hydrated page.
