# Modal built from parts

A user opens the `Profile` modal, which the app builds from `Modal.Root`, `Modal.Overlay`, `Modal.Content`, `Modal.Header`, `Modal.Title`, `Modal.CloseButton`, `Modal.Body` and `Modal.Footer`, and closes it with its `Close profile` button or Escape. The modal keeps its content mounted, so its `Nickname` field stays in the page, hidden, while it is closed. The app's own record of the modal follows every way it closes.

## Sub-features

- `modal-parts-open` opens a modal dialog named by its `Modal.Title`, with the overlay of its `Modal.Overlay` behind it.
- `modal-parts-close` closes it from its `Modal.CloseButton`, a large subtle `CloseButton` named `Close profile`, and tells the app.
- `modal-parts-escape` closes it on Escape and tells the app.
- `modal-parts-kept` keeps the closed modal's `Nickname` field in the page, hidden.
- `modal-parts-settings` changes the modal with one switch for each setting of `Modal.Root`, of `Modal.Overlay`, of `Modal.Content` and of `Modal.CloseButton`. The page writes how often it finished opening and closing. The switches are the names in `apps/playground/src/sections/modal-look-setups.ts`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Modal built from parts` section.
- Press `Open profile`, then press `Close profile` or Escape.
- Read the paragraph that starts `The app records the profile as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/modal-parts.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Open, then close each way.** `modal-parts.e2e.ts` drives "opens as a modal dialog its title names, with its overlay and its Close button, and closes by that button and by Escape".
- **Settings.** `modal-parts.e2e.ts` drives "settings of Modal.Root and of Modal.Overlay change the modal built from parts" and "settings of Modal.Content, of its Close button and of the overlay change each part alone".
- **Refs.** `apps/playground/tests/consumer.e2e.ts` drives "a consumer's ref receives the root element of every component", which reads the ref of each part of the section.

## Gotchas

- `Overlay on its own level` changes nothing a user sees: the overlay is in the top layer, over every `z-index` of the page.
- The drive does not press `Stays on a press outside`, `Lets focus leave`, `Leaves focus`, `Page scrolls`, `Centered`, `Wide padding`, `Slow slide`, `Slow pop`, `Slow overlay`, `Round corners`, `Overlay on its own level` and `In its section`: `modal.md` drives each behaviour option of the same dialog behaviour on `Modal`, which `Modal.Root` shares, and `verify-component-spec` holds the rest.
- `verify-modal-protocol` holds the open state against its model for generated sequences on `Modal`, not on this section.
