# PinInput

A `PinInput` takes a one-time code, one character in each of its cells.

## Sub-features

- `pin-input-live`: a code of six digits that the app holds, each cell named through `getInputProps`. Each switch changes one prop of it, and `Refuse every change` makes the app keep its value. The page shows the last code asked for, every change it and the voucher told of, and the last one completed.
- `pin-input-form`: a voucher of four characters in an `Input.Wrapper` and a form, two of them given by `defaultValue`, with a button that sends the form and one that resets it.
- `pin-input-details`: a code that appears when it is asked for and takes the focus, belongs to a form beside it, and changes its placeholder, corners and native attributes with a button each.
- `pin-input-commands`: a code of four digits that `createPinInput` holds. Buttons beside it fill it, start it again and move the focus a cell back or on, and a line tells how many cells are filled.
- `pin-input-agent`: an agent of UI SDK fills a code it cannot read, is told of a code that does not go in, clears the cells, and cannot fill a disabled one.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PinInput` section below the select fields.
- Scroll on to the `PinInput details` section and press `Ask for the code`.
- Scroll on to the `PinInput from outside` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Typing, Backspace and paste.** `apps/playground/tests/pin-input.e2e.ts` drives "typed digits fill the cells one after another, a letter is turned away, Backspace goes back, a paste fills them all, and the app hears each change and one completed code".
- **Each setting off, then on.** `apps/playground/tests/pin-input.e2e.ts` drives "each setting changes the cells".
- **In a form.** `apps/playground/tests/pin-input.e2e.ts` drives "the first code comes from the server and is sent with the form, the label focuses the first cell, and a reset leaves the code".
- **Details.** `apps/playground/tests/pin-input-details.e2e.ts` drives "a code asked for takes the focus in its first cell, belongs to a form beside it, and takes each setting of its cells".
- **From outside.** `apps/playground/tests/pin-input-commands.e2e.ts` drives "buttons fill, clear and move through the cells, and the page reads the code as the user types it" and "a button pressed before the page's script runs drops the digits typed before it".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to fill and clear `Sign-in code`. `apps/playground/tests/dev/agent-codes.e2e.ts` drives "fills a code it cannot read, is told of a code that does not go in, clears the cells, and cannot fill a disabled one".
- **Before the script runs.** `apps/playground/tests/pin-input.e2e.ts` drives "a code typed before the page's script runs is kept, no cell of the server is replaced, and a button after the cells responds", "a code typed in one cell before the page's script runs is told once and leaves the focus where the user went on", "a code typed in one cell before the page's script runs leaves a refused character out", and, once for each of the first two cells, "a character typed beside the server's in cell N before the page's script runs replaces that one alone".

## Gotchas

- The paste is an event sent from a script, so no drive reads the system's clipboard.
- The code a phone offers from a message comes from the system, so no drive covers it.
