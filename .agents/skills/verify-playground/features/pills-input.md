# PillsInput

A `PillsInput` puts pills and a text field, `PillsInput.Field`, in one box with the label and the messages of an input.

## Sub-features

- `pills-input-press`: a press on the box or on a pill focuses the text field, and the box shows the focus ring.
- `pills-input-keys`: Enter adds a pill and Backspace in the empty field removes the last one, with the handlers of the page.
- `pills-input-error`: an error of the box is the text field's.
- `pills-input-auto`: a field with `type` `auto` takes no room until it has focus.
- `pills-input-disabled`: a disabled field dims its box.
- `pills-input-hidden`: a box whose field has `type` `hidden` still takes focus and calls `onClick`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PillsInput` section. Two guests are pills. `Show the text field only with focus` gives the field the `type` `auto`, and `Close the guest list` disables it. The box `Table` has a hidden field, and each press goes on to the next table.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Adding and removing.** Press the pill of `Aki`, type `Natsu`, press Enter, then Backspace. Add three more guests and read the error, then press the button of `Aki`. `apps/playground/tests/pills-input.e2e.ts` drives "a press on the box or on a pill focuses the text field, Enter adds a pill, and Backspace in the empty field removes the last one".
- **Only with focus.** Check `Show the text field only with focus`, then press the pill of `Haru`. The same file drives "a text field that shows only with focus takes no room at rest".
- **Disabled and hidden.** Check `Close the guest list` and read the opacity of the box, then press the box of `Table`, and Enter. The same file drives "a disabled text field dims its box, and a box with a hidden field answers a press and Enter".

## Gotchas

- `PillsInput` adds and removes nothing by itself. The section's handlers do.
- `verify-component-spec` holds each prop. This drive proves the box on the hydrated page.
