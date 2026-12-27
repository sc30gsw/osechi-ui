# Disabled field

A click on a disabled field does not reach the click handler of what lies behind the field.

## Sub-features

- `disabled-field-press`: a table row that opens on a press, with a disabled `TextInput` and `NativeSelect` in it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Disabled field` section below the `Checkbox` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Pressing.** `apps/playground/tests/disabled-field.e2e.ts` drives "takes the press on it, and the row opens only from its own cells".

## Gotchas

- Playwright's own check refuses a press on a disabled field, so the test forces it.
