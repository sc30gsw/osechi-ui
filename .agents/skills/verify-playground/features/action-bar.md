# ActionBar

An `ActionBar` holds what a user can do with the things they chose. It comes in at the bottom of the window while `opened` is on, and asks the app to close it through `onClose`.

## Sub-features

- `orders-bar`: three checkboxes choose orders, and the bar of the chosen ones is in a portal node of its own, `action-bar-portal`. It holds the number of orders, an `ActionBar.Divider`, a field for a note, `Delete`, which opens a `Modal`, and an `ActionBar.CloseButton` that clears the choice. A status that is not seen tells the number.
- The switches above the list: `Close on Escape`, `At the left` (`position`), `With a line around` (`withBorder`), `Keep the note` (`keepMounted`) and `Slide up` (`transitionProps`).
- The bar of the drafts is rendered in place, in a card that stands in for the window, with its own `radius`, `shadow` and close button. `Hold the drafts` disables that button.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ActionBar` section below `Affix`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choice.** `apps/playground/tests/action-bar.e2e.ts` drives "comes in at the first choice, tells the number, and its close button clears the choice" and reads the bar's distance from the window's sides, the text of the status and the checked boxes.
- **Escape.** The same file drives "closes on Escape only with that setting, and leaves the key to an open dialog". The first Escape closes the `Modal` and the second the bar.
- **Settings.** The same file drives "goes to the left, takes a line around it, slides up, and keeps its note while it is closed" and reads the note after the bar was closed and opened again, with and without `Keep the note`.
- **In a card.** The same file drives "one placed in a card closes, unless its button is held, and comes back with the next choice" and reads whether the close button is disabled and whether the bar is on the page.

## Gotchas

- The bar of the orders is off on a fresh page, so that it covers nothing in the other sections. The one in the card gives the consumer's refs drive its elements.
- `onClose` runs one task after an Escape, so poll for the bar after the key.
- The bar takes 200 milliseconds to leave, so poll its count after a close.
