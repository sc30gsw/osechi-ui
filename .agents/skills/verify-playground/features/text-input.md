# Text input

A user types in a text input that has the library's look, sees the error border only after committing an invalid value, sees the primary border while it has keyboard focus, and cannot type in a disabled one.

## Sub-features

- `input-look` gives the input the library's border, height, background and text colour.
- `input-typing` keeps the primary border, not the error border, while the user types an invalid value.
- `input-error` shows the error border only after the user has committed an invalid value.
- `input-focus` gives the input the primary border while it has keyboard focus.
- `input-disabled` makes a disabled input look disabled and refuse typing.
- `input-scripts-off` keeps the library's border with scripts off.
- `input-agent` lets an agent of UI SDK fill the input it finds by its label, and not a disabled one.

## How to get to it (user POV)

- Read the textbox `Email`.
- Type an invalid address into `Email` and leave the field.
- Tab into `Email`, or try to type into `Disabled input`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes, for e2e too.

- **Look.** Read the input's computed style. `apps/playground/tests/text-input.e2e.ts` drives "has the library's border, height, background and text colour".
- **Typing.** Type an invalid value and keep focus in the field. `apps/playground/tests/text-input.e2e.ts` drives "keeps the primary border, not the error border, while an invalid value is typed and not yet committed".
- **Error.** Type an invalid value and leave the field. `apps/playground/tests/text-input.e2e.ts` drives "shows the error border once the user commits an invalid value".
- **Fixed.** Commit a valid value after an invalid one. `apps/playground/tests/text-input.e2e.ts` drives "takes the library's border back once the user commits a valid value".
- **Focus.** Tab into the input. `apps/playground/tests/text-input.e2e.ts` drives "takes the primary border while it has keyboard focus".
- **Disabled.** Try to type into the disabled input. `apps/playground/tests/text-input.e2e.ts` drives "looks disabled and cannot be typed in when disabled".
- **Scripts off.** `apps/playground/tests/text-input.test.ts` drives "a text input has the library's border with scripts turned off". It stays in Vitest, because e2e's `web()` takes no `javaScriptEnabled`.
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to fill `Email`, then `Disabled input`. `apps/playground/tests/dev/agent-text-inputs.e2e.ts` drives "fills the text input it finds by its label, and cannot fill the disabled one".

## Gotchas

- The error border waits for a committed value, so typing alone shows no error. `committed` in `apps/playground/tests/support/e2e-playground.ts` fills the field and moves focus to the `Default` button, as a user leaves a field.
- The primary border under focus follows `:focus-visible`, so the focus test presses a key after it focuses the field.
- The `Overridden input` belongs to `consumer-styling.md`.
- When an e2e test fails on WebKit, the capture of the failed screen injects `<style>body {}</style>` with no nonce. The playground's policy names the hash of that stylesheet, so the capture does not log a refusal.
