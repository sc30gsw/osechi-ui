# FileInput

A `FileInput` is a field that opens the browser's file dialog and shows the names of the files picked.

## Sub-features

- `file-input-receipt`: one file in a form, with a clear button, a submit button and a reset button. A line tells what the form sent.
- `file-input-photos`: up to three photos that the app holds and shows as pills, with a count beside the clear button. The buttons after it lock the field, close it and leave only the clear button.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `FileInput` section below `Switch`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Receipt.** `apps/playground/tests/file-input.e2e.ts` drives "a press on the field opens the dialog, the file picked shows and is sent, and the clear button takes it away".
- **Photos.** `apps/playground/tests/file-input.e2e.ts` drives "the app holds several photos, refuses too many, and can lock or close the field".

## Gotchas

- The field is a button, so read its text for the names. The file input beside it is not displayed.
