# Input

`Input` renders a field (a root around a control, a native `<input>` unless `component` or `renderRoot` gives another element, with optional sections) and carries `Input.Wrapper`, `Input.ClearButton`, `Input.Label`, `Input.Description`, `Input.Error`, `Input.Success` and `Input.Placeholder`. The wrapper labels the first `Input` created inside it that is still mounted, lists its messages in the input's `aria-describedby` and shows the asterisk. `InputBase` is the wrapper and the field in one component, which `TextInput` renders.

## Sub-features

- `input-wrapper`: a required `Input.Wrapper` with a label, a description and an error that turns into a success message once the user types.
- `input-loading`: a `filled` `Input` with a loader in its right section.
- `input-base`: an `InputBase` with a label and a description.
- `input-clear-button`: a search `Input` whose `Input.ClearButton` takes its size and clears it.
- `input-claim`: an `Input.Wrapper` over a work address the user can unmount and a home address, which takes the label when the work address unmounts and keeps it when it mounts again.
- `input-element`: an `InputBase` that is a button, an `Input` that is a textarea and an `InputBase` that is a select, with a checkbox that locks all three.
- `input-part-props`: a `TextInput` whose label, description, left section and root take props of their own while a checkbox is checked, and an `Input.Wrapper` whose `id` names its `Input`.
- `input-members`: `Input.Label` as a `div` with the asterisk, and `Input.Placeholder` marking its error.
- `input-details`: a price whose label, messages, frame, corners, sides, width and loader change with a button each, a discount in a wrapper that enlarges its texts, and a field that takes neither the name nor the description of its wrapper.
- `input-clear-button-settings`: a clear button that buttons disable, enlarge and draw without a surface.
- `parts-of-an-input`: a section of its own, below, with a field that has a sign, a unit and a note, fields that take their look from a theme, tags in a field, a select that starts at its default, and a checkbox whose label holds a link.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Input` section above the text input.
- Scroll on to the `Details of a field` section for one button per setting.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The wrapper and its Input.** Type into the wrapped field and watch the error give way to the success message. `apps/playground/tests/input.e2e.ts` drives "the wrapper labels and describes its Input, swaps the error for the success as the user types, and shows the asterisk".
- **InputBase and the clear button.** `apps/playground/tests/input.e2e.ts` drives "InputBase labels and describes its input, and Input.ClearButton takes the Input's size and clears it".
- **The claim.** Uncheck and check "Use a work address". `apps/playground/tests/input.e2e.ts` drives "the first Input created under a wrapper holds its label, the other takes it when that one unmounts and keeps it when it mounts again", the steps `formal/input-states/InputStates.tla.ts` models.
- **Another element.** Click "Favourite tea", type two lines into "Delivery notes", pick a "Parcel size", and check and uncheck "Lock these three fields" after each. `apps/playground/tests/input-element.e2e.ts` drives "InputBase with component button is a trigger that a click fills in, its label names and a lock disables", "Input with component textarea takes several lines, keeps the wrapper's label and required, and a lock disables it" and "InputBase with component select offers its options, describes the choice and a lock disables it".
- **Props of the parts.** Check and uncheck "Give the parts props of their own", then press the label "Postcode". `apps/playground/tests/input-part-props.e2e.ts` drives "a TextInput's label becomes a larger heading that still names the field, its description, section and root take their props, and each goes back when they are taken away" and "the id of an Input.Wrapper is its input's, and a press on the label focuses it".
- **Details of a field.** `apps/playground/tests/field-details.e2e.ts` drives "a field takes a required mark, a label that is no label element, another order, a frame of the app's own and larger texts", "a field takes the corners, the width of its sides, who takes a press on them, its own width and a loader on either side", "an error and a success change the message and the field, and each can be kept off the field" and "a field can keep out of its wrapper's names, and a clear button takes a size, a look and a disabled state".
- **Loading and placeholder.** `apps/playground/tests/input.e2e.ts` drives "a loading Input shows its loader in the right section, and a placeholder marks its error".
- **Note, and a link in a label.** `apps/playground/tests/input-parts.e2e.ts` drives "the sections beside a field stay level with it above a note, and a link in a label leaves its box alone".
- **Theme, tags and select.** `apps/playground/tests/input-parts.e2e.ts` drives "a theme gives every field its look, a prop of a field wins, tags are added and removed inside a field, and a select starts at its default".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, ids and looks of the family; this drive proves them on the hydrated page.
