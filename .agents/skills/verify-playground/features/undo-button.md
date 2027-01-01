# UndoButton

An `UndoButton` of `@osechi/animated` acts at a press, and then offers to take the action back for some seconds.

## Sub-features

- `undo-button-undo`: a press acts at once and the button turns into its undo, and a press on that takes the action back.
- `undo-button-time`: once the time is up the action stands, and with `once` the button stays as it is and keeps the focus.
- `undo-button-hold`: the time stands still while the pointer is back on the button.
- `undo-button-no-limit`: with no time limit the button waits for the press, without a ring.
- `undo-button-less-motion`: for a reader who asks for less motion only the seconds count.
- `undo-button-direction`: from right to left the seconds stand on the left of the undo.
- `undo-button-settings`: each setting changes the button when switched on, and gives it back when switched off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `UndoButton` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Acting and taking back.** Press "Archive", then press "Undo". `apps/playground/tests/undo-button.e2e.ts` drives "a press acts at once and the button turns into its undo, and a press on that takes the action back".
- **The time runs out.** Press Enter on "Send the invoice" and wait. `apps/playground/tests/undo-button.e2e.ts` drives "once the time is up the action stands, and a button of one use stays as it is and keeps the focus".
- **Coming back.** Press "Archive", move the pointer away and back. `apps/playground/tests/undo-button.e2e.ts` drives "the time stands still while the pointer is back on the button, and goes on when it leaves".
- **No limit.** Press "Hide the post", then "Show it again". `apps/playground/tests/undo-button.e2e.ts` drives "with no time limit the button waits for the press, without a ring".
- **Less motion.** Ask for less motion while the time runs. `apps/playground/tests/undo-button.e2e.ts` drives "for a reader who asks for less motion the label changes at once and only the seconds count".
- **Right to left.** Press the button of the Arabic group. `apps/playground/tests/undo-button.e2e.ts` drives "from right to left the seconds stand on the left of the undo".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/undo-button.e2e.ts` drives one test for each setting, such as "size lg changes an UndoButton when it is switched on, and gives it back when it is switched off".

## Gotchas

- A press within 300 ms of the one before it does nothing, so a drive presses until the state changes.
- `verify-formal-undo-button` holds every order of events. `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look.
