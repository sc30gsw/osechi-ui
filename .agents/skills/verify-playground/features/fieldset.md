# Fieldset

A `Fieldset` groups fields under a `legend`, with the variants `default`, `filled` and `unstyled`, a `radius`, and the native `disabled`, which turns off every control inside it.

## Sub-features

- `fieldset-live`: the group of a small delivery form. Each switch, `Disabled`, `Filled`, `Unstyled`, `Small corners`, `Legend` and `Legend on the border`, changes one prop of it. `Two columns` makes the group a grid with a maximum width, with its fields side by side, and `Error on City` makes one of them taller.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Fieldset` section below `TextInput`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/fieldset.e2e.ts` drives "disabling the group disables its fields and its button and leaves them out of the form, and each setting changes the look": it presses the button inside and sends the form, disables the group and reads that both fields and the button are off and that the form sends nothing, then reads the background, the corners, the line and the accessible name before and after the switch of each. In two columns it reads that the labels and the inputs of both fields are on the same lines, with the legend on the border, also when an error makes City taller.

## Gotchas

- `Unstyled` wins over `Filled`, and the `unstyled` variant has square corners whatever the radius.
- `verify-component-spec` and `verify-visual-spec` hold the full prop, part and `--fieldset-radius` contract; this drive proves it live on the hydrated playground page.
