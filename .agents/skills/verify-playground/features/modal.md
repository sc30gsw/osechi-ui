# Modal

A user opens the `Settings` modal, types in it, and closes it with Escape, a press outside, or its `Close` button. The app's own record of the modal follows every way it closes. Nine switches above the opener turn each behaviour option off and on, and the drive checks both sides of each. Six more change what the modal holds and how it looks.

## Sub-features

- `modal-open` opens the modal over the page when the app asks.
- `modal-escape` closes it on Escape and tells the app, while `Escape closes` is on; with it off, Escape leaves it open.
- `modal-press-outside` closes it on a press outside and tells the app, while `Press outside closes` is on; with it off, the press leaves it open.
- `modal-close` closes it from `Close` and tells the app, while `Close button` is on; with it off, the dialog has no Close button.
- `modal-overlay` shows a dim layer behind the dialog while `Overlay` is on and none while it is off.
- `modal-focus-contained` keeps focus inside it while it is open and `Trap focus` is on; with it off, Tab reaches `Page behind`.
- `modal-return-focus` puts focus back on `Open modal` after closing while `Return focus` is on, and not while it is off.
- `modal-lock-scroll` locks the page's scroll and makes the dialog `aria-modal` while `Lock scroll` is on, and does neither while it is off.
- `modal-keep-mounted` keeps the closed modal's content in the page, hidden, while `Keep mounted` is on, and removes it while it is off.
- `modal-press-inside` keeps it open on a press inside.
- `modal-tokens` shows the dialog, its text, border, radius and dim layer in the colours of their own tokens.
- `modal-input-kept` keeps what the user typed in `Name`.
- `modal-scroll` keeps the title and the Close button at the top while a long body scrolls, and with `Own scroll area` on the app's own component scrolls in place of the dialog.
- `modal-overlay-look` gives the dim layer the colour, opacity and blur of `Red blurred overlay`.
- `modal-no-label` opens a dialog with no title that keeps its Close button, and with `Close button` off too it has no header.
- `modal-autofocus` puts focus on the element marked `data-autofocus` while `Start on the note` is on.
- `modal-initial-focus` puts focus on the hidden text of a `FocusTrap.InitialFocus` while `Start on a hidden element` is on, and on `Close` while it is off.
- `modal-portal` renders the modal in a portal of its own, `#modal-portal`, while `Within portal` is on, as it is at first, and in its section while it is off. The server writes nothing of a modal in a portal.
- `modal-open-on-load` shows the modal once the page `/?open-modal` is hydrated.
- `modal-model` agrees with `formal/modal/Modal.tla` at every step from every state it reaches.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Modal` section.
- Press a switch to turn an option off, then press `Open modal`.
- Type in the textbox `Name` in the dialog `Settings`.
- Press Escape, press outside the dialog, or press `Close`.
- Read the paragraph that starts `The app records the modal as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/modal.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Open, close each way, press inside.** `modal.e2e.ts` drives "starts closed, opens as a modal over the page, closes each way and stays open on a press inside".
- **Tokens.** `modal.e2e.ts` drives "the open dialog takes its colours, border and radius from their own tokens", with each colour token set to a sentinel colour of its own, so the page is painted in them.
- **Each option, off then on.** One test per switch: "Escape closes the modal only while Escape closes is on", "a press outside closes the modal only while Press outside closes is on", "the dialog holds a Close button only while Close button is on", "a dim layer covers the page only while Overlay is on", "focus stays in the open modal only while Trap focus is on", "closing the modal returns focus to its opener only while Return focus is on", "the page behind is scroll-locked and the dialog aria-modal only while Lock scroll is on" and "a closed modal keeps its content in the page only while Keep mounted is on".
- **Look, layout and place.** `apps/playground/tests/modal-features.e2e.ts` drives "a long Modal scrolls under its header, and a scroll area of the app's own scrolls in its place", "overlayProps give the overlay a colour, an opacity and a blur", "a Modal without a label keeps its Close button, and with neither it has no header", "opening puts focus on the element marked data-autofocus, also one Tab does not reach" "the Modal renders in its portal, outside its section, and in the section with withinPortal off, and closes in every way there" and "a page whose Modal is open on load shows it once the page is hydrated, over the page and with focus in it". `apps/playground/tests/dev/dev-diagnostics.e2e.ts` drives "a page whose Modal is open on load reports no console error or warning, nor a diagnostic of Solid's development build".
- **First focus on a hidden element.** `apps/playground/tests/focus-trap-initial-focus.e2e.ts` drives "goes to hidden text in place of a Modal's Close button".
- **Every sequence.** Run fixed and generated sequences of presses, keys and typing. `apps/playground/tests/modal-protocol.e2e.ts` drives "for fixed sequences that take every action, and for every generated sequence of user actions, the modal agrees with a model of open and closed", which covers focus and the typed value.
- **Every step of the model.** `apps/playground/tests/modal.model.e2e.ts` replays each open, close, press and switch from each of the 28 states the model reaches once an exit transition has ended.

## Gotchas

- Safari does not focus a button on press.
- Tab may leave the page for the browser's own controls.
- `verify-modal-protocol` holds the open state against its model for generated sequences, and `verify-formal-modal` holds one Modal's open and close against `formal/modal/Modal.tla` from every state.
