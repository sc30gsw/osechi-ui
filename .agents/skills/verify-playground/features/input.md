# Input

`Input` renders a field (a root around a native `<input>` with optional sections) and carries `Input.Wrapper`, `Input.ClearButton`, `Input.Label`, `Input.Description`, `Input.Error`, `Input.Success` and `Input.Placeholder`. The wrapper labels the first `Input` created inside it that is still mounted, lists its messages in the input's `aria-describedby` and shows the asterisk. `InputBase` is the wrapper and the field in one component, which `TextInput` renders.

## Sub-features

- `input-wrapper`: a required `Input.Wrapper` with a label, a description and an error that turns into a success message once the user types.
- `input-loading`: a `filled` `Input` with a loader in its right section.
- `input-base`: an `InputBase` with a label and a description.
- `input-clear-button`: a search `Input` whose `Input.ClearButton` takes its size and clears it.
- `input-claim`: an `Input.Wrapper` over a work address the user can unmount and a home address, which takes the label when the work address unmounts and keeps it when it mounts again.
- `input-members`: `Input.Label` as a `div` with the asterisk, and `Input.Placeholder` marking its error.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Input` section above the text input.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The wrapper and its Input.** Type into the wrapped field and watch the error give way to the success message. `apps/playground/tests/input.e2e.ts` drives "the wrapper labels and describes its Input, swaps the error for the success as the user types, and shows the asterisk".
- **InputBase and the clear button.** `apps/playground/tests/input.e2e.ts` drives "InputBase labels and describes its input, and Input.ClearButton takes the Input's size and clears it".
- **The claim.** Uncheck and check "Use a work address". `apps/playground/tests/input.e2e.ts` drives "the first Input created under a wrapper holds its label, the other takes it when that one unmounts and keeps it when it mounts again", the steps `formal/input-states/InputStates.tla` models.
- **Loading and placeholder.** `apps/playground/tests/input.e2e.ts` drives "a loading Input shows its loader in the right section, and a placeholder marks its error".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, ids and looks of the family; this drive proves them on the hydrated page.
