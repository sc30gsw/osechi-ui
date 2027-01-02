# Toolbar

A `Toolbar` puts toggles, groups of toggles and lines in one bar that is one tab stop. `Toolbar.Toggle` shows what its owner holds, and `Toolbar.ToggleGroup` holds one value or several.

## Sub-features

- `toolbar-keys`: the arrows, Home and End move over the toggles of every group, and Tab comes back to the last one.
- `toolbar-orientation`: without `loop` the keys stop at the ends, and a vertical toolbar takes the up and down arrows.
- `toolbar-values`: a `single` group holds one item or none, and a `multiple` group any number in the order pressed.
- `toolbar-disabled`: a disabled toggle and a disabled group take no press and no key.
- `toolbar-size`: a smaller toolbar with its own corners and no border holds its own value.
- `toolbar-variant`: `light` tints the toggles that are on, and `filled` paints them solid.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Toolbar` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Keys.** Focus "Undo", press the arrows, Home and End, leave with Shift+Tab and come back with Tab, and read which toggle has the focus. `apps/playground/tests/toolbar.e2e.ts` drives "the arrows, Home and End move over the toggles of every group, and Tab comes back to the last".

- **Orientation.** Press "No loop" and "In a column", focus "News" and press the up and down arrows. `apps/playground/tests/toolbar.e2e.ts` drives "without loop the keys stop at the end, and a vertical toolbar takes the up and down arrows".

- **Values.** Press "Right", "Strike" and "Underline", read the two statuses, and press "Right" again. `apps/playground/tests/toolbar.e2e.ts` drives "a single group holds one item or none, and a multiple group any number".

- **Disabled.** Press "No Undo" and "Lock alignment", click "Center", and press the right arrow on "Bold". `apps/playground/tests/toolbar.e2e.ts` drives "a disabled toggle and a disabled group take no press and no key".

- **Size.** Read the height of a toggle of the "Zoom" toolbar and the corners and the border of the bar, and press "50%" and the disabled "800%". `apps/playground/tests/toolbar.e2e.ts` drives "a smaller toolbar with no border keeps its own value, and its disabled item takes no press".

- **Variant.** Read the background of "Left", press "Tinted", and read it again. `apps/playground/tests/toolbar.e2e.ts` drives "the light variant tints the toggles that are on".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, `--toolbar-*` variables, sizes and states of `Toolbar`, and `verify-formal-toolbar` its focus; this drive proves them live on the hydrated playground page.
