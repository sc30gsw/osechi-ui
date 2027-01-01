# SendButton

A `SendButton` of `@osechi/animated` is a button that sends: it narrows to its icon while the sending is on its way, and then says that it was sent or that it failed.

## Sub-features

- `send-button-send`: a press runs the sending once. The button narrows, its icon flies, and then it shows what became of it.
- `send-button-field`: a text field beside it keeps the focus.
- `send-button-refused`: a failure stays on the button until the next try.
- `send-button-form`: as the submit button of a form it shows the status the app gives.
- `send-button-less-motion`: where the user asks for less motion the button keeps its width and a loader turns.
- `send-button-settings`: each switch below the first button changes one prop.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `SendButton` section. "Message arrives" and "Message is lost" end the sending of the first button.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Send and field.** `apps/playground/tests/send-button.e2e.ts` drives "a press sends once, the button narrows to its icon and then says that it was sent, and the field keeps the focus".
- **Refusal and keyboard.** The same file drives "a lost message stays on the button until Enter sends it again".
- **Form.** The same file drives "in a form it sends the form, and shows the status the app gives".
- **Less motion.** The same file drives "where the user asks for less motion a loader takes the place of the flight".
- **Settings.** The same file drives "each setting changes the button, and gives it back when it is switched off".

## Gotchas

- The box of the button keeps its width while it is pending. Read the width of its `::before` to see it narrow.
- The sending shows for 300 ms at least, however fast it ends.
