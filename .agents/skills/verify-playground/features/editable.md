# Editable

An `Editable` shows a text that the user edits in place. `createEditable` drives it, so a button outside it can change the text too.

## Sub-features

- `editable-edit`: a click or Enter on the text edits it, Enter submits, Escape gives the text back, and leaving the field submits.
- `editable-buttons`: `Edit`, `Save` and `Cancel` do the same, and the focus goes back to the text.
- `editable-lines`: a note of several lines grows with its text, and Ctrl+Enter submits it.
- `editable-settings`: a double click to edit, Enter alone to submit, and read-only.
- `editable-held`: a number of cups that the app holds takes digits alone, and is not edited while it is sold out.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Editable` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Edit.** Click the drink, type and press Enter. `apps/playground/tests/editable.e2e.ts` drives "a click edits the drink, Enter submits it, Escape gives it back, and leaving the field submits it".
- **Buttons.** The same file drives "the buttons start, cancel and submit the edit, and give the focus back to the text".
- **Lines.** The same file drives "a note of several lines grows with its text, and Ctrl+Enter submits it".
- **Settings.** The same file drives "the settings take the double click, Enter alone, and read-only".
- **Held by the app.** The same file drives "a text that the app holds takes only what the app takes, gives the focus to the app's button, and is not edited while disabled".

## Gotchas

- The text is a button named by the label and the text, such as `Drink to order Sencha leaves`. The field is named `Drink to order`.
- A click on the text gives it the focus first, and that starts the edit. The release then lands on the field.
- `verify-formal-editable` holds each step of the edit and of the focus, and `verify-component-spec` the parts and props.
