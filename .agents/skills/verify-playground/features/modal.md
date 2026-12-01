# Modal

A user opens the `Settings` modal, types in it, and closes it with Escape, a press outside, or its `Close` button. The app's own record of the modal follows every way it closes.

## Sub-features

- `modal-open` opens the modal over the page when the app asks.
- `modal-escape` closes it on Escape and tells the app.
- `modal-press-outside` closes it on a press outside and tells the app.
- `modal-close` closes it from `Close` and tells the app.
- `modal-press-inside` keeps it open on a press inside.
- `modal-focus-contained` keeps focus inside it while it is open.
- `modal-input-kept` keeps what the user typed in `Name`.
- `modal-light-dismiss-fallback` closes on a press outside through the fallback alone, and not on a press inside or a drag that ends outside.

## How to get to it (user POV)

- Press `Open modal`.
- Type in the textbox `Name` in the dialog `Settings`.
- Press Escape, press outside the dialog, or press `Close`.
- Read the paragraph that starts `The app records the modal as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open.** Press `Open modal`. `apps/playground/tests/modal.test.ts` drives "starts closed and opens as a modal over the page when the app asks".
- **Close each way.** Press Escape, press outside, and press `Close`. `apps/playground/tests/modal.test.ts` drives "tells the app it closed, whichever way the user closed it".
- **Press inside.** `apps/playground/tests/modal.test.ts` drives "stays open when the user presses inside it".
- **Every sequence.** Run fixed and generated sequences of presses, keys and typing. `apps/playground/tests/modal-protocol.test.ts` drives "for fixed sequences that take every action, and for every generated sequence of user actions, the modal agrees with a model of open and closed", which covers focus and the typed value.
- **Fallback.** `apps/playground/tests/modal-protocol.test.ts` drives "the fallback alone closes on a press outside, and not on a press inside or a drag that ends outside".

## Gotchas

- Safari does not focus a button on press.
- Tab may leave the page for the browser's own controls.
- The light-dismiss fallback only runs in WebKit.
- `verify-modal-protocol` holds the open state against its model for generated sequences.
