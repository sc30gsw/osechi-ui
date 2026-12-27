# PinInput

A `PinInput` takes a one-time code, one character in each of its cells.

## Sub-features

- `pin-input-live`: a code of six digits that the app holds, each cell named through `getInputProps`. Each switch changes one prop of it, and `Refuse every change` makes the app keep its value. The page shows the last code asked for, every change it and the voucher told of, and the last one completed.
- `pin-input-form`: a voucher of four characters in an `Input.Wrapper` and a form, two of them given by `defaultValue`, with a button that sends the form and one that resets it.
- `settings-of-a-pin-input`: a section of its own, below, with a code whose switches change what the browser offers, the keyboard, the mark in empty cells and the names, and a code that takes the focus as it comes.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PinInput` section below the select fields.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Typing, Backspace and paste.** `apps/playground/tests/pin-input.e2e.ts` drives "typed digits fill the cells one after another, a letter is turned away, Backspace goes back, a paste fills them all, and the app hears each change and one completed code".
- **Each setting off, then on.** `apps/playground/tests/pin-input.e2e.ts` drives "each setting changes the cells".
- **In a form.** `apps/playground/tests/pin-input.e2e.ts` drives "the first code comes from the server and is sent with the form, the label focuses the first cell, and a reset leaves the code".
- **Before the script runs.** `apps/playground/tests/pin-input.e2e.ts` drives "a code typed before the page's script runs is kept, no cell of the server is replaced, and a button after the cells responds", "a code typed in one cell before the page's script runs is told once and leaves the focus where the user went on", "a code typed in one cell before the page's script runs leaves a refused character out", and, once for each of the first two cells, "a character typed beside the server's in cell N before the page's script runs replaces that one alone".
- **Keyboard, names and focus.** `apps/playground/tests/pin-input-settings.e2e.ts` drives "each setting reaches every cell, and a code shown later takes the focus".

## Gotchas

- The paste is an event sent from a script, so no drive reads the system's clipboard.
- The code a phone offers from a message comes from the system, so no drive covers it.
