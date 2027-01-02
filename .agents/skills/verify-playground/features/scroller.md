# Scroller

A `Scroller` holds a row that is wider than its place. A control stands at each end where more waits.

## Sub-features

- `scroller-controls`: a press of a control scrolls towards its side, and a control hides where nothing waits.
- `scroller-drag`: a mouse drags the row, and the release chooses nothing.
- `scroller-keyboard`: an item that takes the focus comes out from under a control.
- `scroller-settings`: both controls stay in view, grow, or go, and dragging is turned off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Scroller` section. The buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Controls, drag, keyboard and settings.** Press, drag and tab through the row, then press each button. `apps/playground/tests/scroller.e2e.ts` drives "scrolls by its controls, by a drag and by the keyboard, and follows its settings".

## Gotchas

- The setting buttons add up: a setting stays on until its button is pressed again.
- `verify-formal-scroll-to` holds what a drag and the click after it do. This drive proves them on the hydrated page.
- In Firefox the scrolled row is a tab stop of its own, before its first button. The drive presses Tab once more there.
