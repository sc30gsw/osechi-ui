# Text input

A user types in a text input that has the library's look, sees the error border only after committing an invalid value, sees the primary border while it has keyboard focus, and cannot type in a disabled one.

## Sub-features

- `input-look` gives the input the library's border, height, background and text colour.
- `input-error` shows the error border only after the user has committed an invalid value.
- `input-focus` gives the input the primary border while it has keyboard focus.
- `input-disabled` makes a disabled input look disabled and refuse typing.
- `input-scripts-off` keeps the library's border with scripts off.

## How to get to it (user POV)

- Read the textbox `Email`.
- Type an invalid address into `Email` and leave the field.
- Tab into `Email`, or try to type into `Disabled input`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Look.** Read the input's computed style. `apps/playground/tests/text-input.test.ts` drives "has the library's border, height, background and text colour".
- **Error.** Type an invalid value and commit it. `apps/playground/tests/text-input.test.ts` drives "shows the error border only after the user has committed an invalid value".
- **Focus.** Tab into the input. `apps/playground/tests/text-input.test.ts` drives "takes the primary border while it has keyboard focus".
- **Disabled.** Try to type into the disabled input. `apps/playground/tests/text-input.test.ts` drives "looks disabled and cannot be typed in when disabled".
- **Under e2e.** `apps/playground/tests/text-input.e2e.ts` drives the look, the error and focus borders and the disabled input in each engine, through `vp run test:e2e`.
- **Scripts off.** `apps/playground/tests/text-input.test.ts` drives "a text input has the library's border with scripts turned off".

## Gotchas

- The error border waits for a committed value, so typing alone shows no error.
- The `Overridden input` belongs to `consumer-styling.md`.
