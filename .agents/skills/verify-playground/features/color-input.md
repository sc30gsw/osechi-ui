# ColorInput

A `ColorInput` lets a user type the colour of a text, or pick it in a dropdown that opens under the field.

## Sub-features

- `color-input-typed`: a colour that is typed reaches the app, and a text that is no colour gives way to the last colour when the user leaves.
- `color-input-picked`: the dropdown opens with the focus, writes the colour that is picked and keeps the focus in the field.
- `color-input-swatches`: a field with only swatches closes its dropdown at a press of one.
- `color-input-settings`: a format with an opacity, a larger field, a field that only takes picked colours, one that can only be read, one without its sections, and a value that the app does not take.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorInput` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Typed.** Type in the `Text color` field and read the output. `apps/playground/tests/color-input.e2e.ts` drives "a typed colour reaches the app, and a text that is no colour is put right".
- **Picked.** The same file drives "the dropdown opens with the focus and writes the colour that is picked".
- **Swatches.** The same file drives "a press of a swatch closes the dropdown of a field that asks for it".
- **Settings.** The same file drives "the settings change the format, the size, and what the user can do".

## Gotchas

- The dropdown is in a portal, outside the section.
- Nothing in the dropdown takes the focus. The field is its keyboard way.
- The eye dropper shows only in a browser that has one.
- `verify-component-spec` holds the parts and props.
