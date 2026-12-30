# Modal stack

The `Modal stack` section shows three Modals, Account, Settings and Confirm, in one `Modal.Stack`. Each Modal holds the same buttons: one to open and one to close each Modal, and `Close all`. The page prints which Modals are open and the order the app opened them in. `Stack the Modals` takes the Modals out of the stack and puts them back. `Keep one card in sight` sets `maxDepth` to 1, and `Hide the covered Modals` turns `withStackTransform` off.

## Sub-features

- `modal-stack-dim` draws one dim layer, the lowest open Modal's, while the Modals are in the stack, and one for each open Modal while they are not.
- `modal-stack-escape` closes the top Modal alone on one Escape, and the Modal opened before it comes back to its full size.
- `modal-stack-close-under` closes a Modal under the top one without closing the Modals above it.
- `modal-stack-cards` shows the Modals under the top one as cards that peek out above it, up to `maxDepth` of them, and none with `withStackTransform` off.
- `modal-stack-model` agrees with `formal/modal-stack/ModalStack.tla.ts` at every step from every state it reaches.

## How to get to it (user POV)

- Follow the `Modal stack` link, or scroll to the `Modal stack` section.
- Press `Open Account`, then `Open Settings` inside Account, then press Escape.
- Press `Stack the Modals` and open the same Modals again.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/modal-stack.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Dim layers, off then on.** `modal-stack.e2e.ts` drives "with the stack off every open Modal dims the page, and with it on only the lowest one does".
- **Escape and a close under the top.** `modal-stack.e2e.ts` drives "Escape closes the top Modal alone, and the page stays dimmed under the ones that stay open".
- **Cards.** `apps/playground/tests/modal-stack-cards.e2e.ts` opens three Modals at 1280 and at 390 pixels, with `maxDepth` 1 and with `withStackTransform` off, with a still image before and after each.
- **Every step of the model.** `apps/playground/tests/modal-stack.model.e2e.ts` replays each open, close, `Close all` and Escape from each of the 16 states the model reaches from the empty stack.

## Gotchas

- Only the top Modal's buttons take presses: the Modals under it are inert, so the replay presses the button inside the top dialog.
- The page's order of the Modals is the app's own record of the order it opened them in, so only an Escape shows which Modal the stack closes.
- `verify-formal-modal-stack` holds the order against the model; `verify-modal-protocol` holds one Modal's open state.
