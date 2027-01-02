# Dialog

A `Dialog` is a small window in a corner of the screen, over a page that stays in use. The app opens and closes it.

## Sub-features

- `dialog-letters`: a dialog in a portal node of its own, `dialog-portal`, which `Letters` opens and closes. The buttons below `Letters` change its place, its width, its surface, its close button, its motion and whether it stays in the document while it is closed.
- An open dialog without a portal, in a card that stands in for the window.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Dialog` section below `Affix`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, use, close.** `apps/playground/tests/dialog.e2e.ts` drives "the app opens it in the corner over the page, which stays in use, and its close button asks the app to close it".

## Gotchas

- Escape and a press outside do not close it: that is `Modal`.
- The dialog moves for 200 milliseconds as it opens, so read its place after `settled`.
- The dialog lies over what is in its corner, so move it only to a corner with no button under it.
