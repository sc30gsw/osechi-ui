# Input

`Input` renders a field (a root around a native `<input>` with optional sections) and carries `Input.Wrapper`, `Input.Label`, `Input.Description`, `Input.Error`, `Input.Success` and `Input.Placeholder`. The wrapper labels the `Input` inside it, lists its messages in the input's `aria-describedby` and shows the asterisk.

## Sub-features

- `input-wrapper`: a required `Input.Wrapper` with a label, a description and an error that turns into a success message once the user types.
- `input-loading`: a `filled` `Input` with a loader in its right section.
- `input-members`: `Input.Label` as a `div` with the asterisk, and `Input.Placeholder` marking its error.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Input` section above the text input.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The wrapper and its Input.** Type into the wrapped field and watch the error give way to the success message. `apps/playground/tests/input.e2e.ts` drives "the wrapper labels and describes its Input, swaps the error for the success as the user types, and shows the asterisk".
- **Loading and placeholder.** `apps/playground/tests/input.e2e.ts` drives "a loading Input shows its loader in the right section, and a placeholder marks its error".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, ids and looks of the family; this drive proves them on the hydrated page.
