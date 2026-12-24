# Modals manager

The `Modals manager` section opens modals from function calls. `ModalsProvider` shows the one opened last, and the page prints what the app was told.

## Sub-features

- `modals-manager-confirm` opens a question from one call, tells the app the answer and then the close, and stays open with `closeOnConfirm` false.
- `modals-manager-over` shows a modal opened from a modal in its place, and the first one again after the second closes.
- `modals-manager-close-all` closes every modal from the top down.
- `modals-manager-registered` opens a registered modal and changes its inner props.
- `modals-manager-update` changes the heading, the content and the closing of an open modal.
- `modals-manager-outside` opens a modal from a function outside components, and `Centered` moves it through `modalProps`.

## How to get to it (user POV)

- Scroll to the `Modals manager` section, below `Modal stack`.
- Press `Delete the file`, then `Delete` or `Keep it`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/modals-manager.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Confirm.** It drives "a confirm modal asks, tells the app the answer, and closes, or stays open when told to".
- **One over another.** It drives "a modal opened from a modal takes its place, keeps focus inside, and gives it back when it closes".
- **Registered, updated and outside.** It drives "a registered modal, an open modal and a call outside components show what the app gives them".

## Gotchas

- One dialog holds every modal, so the heading tells which one is shown.
- `verify-formal-modals-manager` holds the order and the handlers against the model.
