# Text input

A user types in a text input that has the library's look, sees the error line only after committing an invalid value, sees the focus ring while it has keyboard focus, and cannot type in a disabled one.

## Sub-features

- `input-look` gives the input the library's corners, height, background and text colour.
- `input-typing` keeps the focus ring, not the error line, while the user types an invalid value.
- `input-error` shows the error line only after the user has committed an invalid value.
- `input-focus` gives the input the focus ring while it has keyboard focus.
- `input-disabled` makes a disabled input look disabled and refuse typing.
- `input-scripts-off` keeps the library's background with scripts off.
- `input-agent` lets an agent of UI SDK fill the input it finds by its label, and not a disabled one.
- `input-agent-error` tells an agent of UI SDK why the app refuses a value, until it gives one the app takes.

## How to get to it (user POV)

- Read the textbox `Email`.
- Type an invalid address into `Email` and leave the field.
- Tab into `Email`, or try to type into `Disabled input`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes, for e2e too.

- **Look.** Read the input's computed style. `apps/playground/tests/text-input.e2e.ts` drives "has the library's corners, height, background and text colour".
- **Typing.** Type an invalid value and keep focus in the field. `apps/playground/tests/text-input.e2e.ts` drives "keeps the focus ring, not the error line, while an invalid value is typed and not yet committed".
- **Error.** Type an invalid value and leave the field. `apps/playground/tests/text-input.e2e.ts` drives "shows the error line once the user commits an invalid value".
- **Fixed.** Commit a valid value after an invalid one. `apps/playground/tests/text-input.e2e.ts` drives "loses the error line once the user commits a valid value".
- **Focus.** Tab into the input. `apps/playground/tests/text-input.e2e.ts` drives "takes the focus ring while it has keyboard focus".
- **Disabled.** Try to type into the disabled input. `apps/playground/tests/text-input.e2e.ts` drives "looks disabled and cannot be typed in when disabled".
- **Scripts off.** `apps/playground/tests/text-input.test.ts` drives "a text input has the library's background with scripts turned off". It stays in Vitest, because e2e's `web()` takes no `javaScriptEnabled`.
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to fill `Email`, then `Disabled input`. `apps/playground/tests/dev/agent-text-inputs.e2e.ts` drives "fills the text input it finds by its label, and cannot fill the disabled one".
- **Agent's error.** On the same page, ask an agent to fill `Team name` with two letters, with two others, then with a longer name. `apps/playground/tests/dev/agent-errors.e2e.ts` drives "is told why the app refuses each name, until it gives one the app takes".

## Gotchas

- The error line waits for a committed value, so typing alone shows no error. `committed` in `apps/playground/tests/support/e2e-playground.ts` fills the field and moves focus to the `Default` button, as a user leaves a field.
- The focus ring follows `:focus-visible`, so the focus test presses a key after it focuses the field.
- The `Overridden input` belongs to `consumer-styling.md`.
- When an e2e test fails on WebKit, the capture of the failed screen injects `<style>body {}</style>` with no nonce. The playground's policy names the hash of that stylesheet, so the capture does not log a refusal.
