# Asked before it closes

A user edits a note in a `Modal` or in a `Drawer`. While the text is saved, each closes as usual. With text that is not saved, the Modal opens a second Modal that asks `Leave without saving?`, and the Drawer stays open and says to save first.

## Sub-features

- `close-guard-saved` closes the Modal on Escape with no question while nothing changed.
- `close-guard-question` opens the question on Escape and on `Done with the note` while the text is not saved.
- `close-guard-keep` keeps the Modal and its text on `Keep writing`.
- `close-guard-leave` closes both Modals on `Leave` and saves nothing.
- `close-guard-drawer` keeps the Drawer open on its close button and shows why, until the text is saved.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Asked before it closes` section.
- Press `Edit in a Modal` or `Edit in a Drawer`, change the note, then close it in any way.
- Read the paragraph that starts `The app shows`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/close-guard.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Close with nothing to lose.** `close-guard.e2e.ts` drives "a Modal whose text did not change closes on Escape with no question".
- **Ask in a second Modal.** `close-guard.e2e.ts` drives "a Modal with unsaved text asks in a second Modal, stays when the user keeps writing and closes when they leave".
- **Refuse with a reason.** `close-guard.e2e.ts` drives "a Drawer with unsaved text stays open and says why, and closes once the text is saved".

## Gotchas

- The app that sets `opened` itself is never asked. Only a close that the user asks for is.
- The drive does not press outside or pull the Drawer. `packages/core/tests/close-guard.browser.test.tsx` holds every way to close.
