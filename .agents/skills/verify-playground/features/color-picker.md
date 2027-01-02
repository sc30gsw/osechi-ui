# ColorPicker

A `ColorPicker` lets a user choose the colour and the opacity of a brand in an area, on two sliders or from four swatches.

## Sub-features

- `color-picker-drag`: a drag in the area changes the colour while it lasts, and tells the app once at the release.
- `color-picker-keys`: the keys move the area, the hue and the opacity.
- `color-picker-swatches`: a press of a swatch chooses its colour and marks it.
- `color-picker-settings`: a format without an opacity, a larger picker, only the swatches, a value that the app does not take, and a picker out of the tab order.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorPicker` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press the area, move and release, and read the output. `apps/playground/tests/color-picker.e2e.ts` drives "a drag in the area changes the colour, and tells the app once at the release".
- **Keys.** The same file drives "the keys move the area, the hue and the opacity".
- **Swatches.** The same file drives "a press of a swatch chooses its colour".
- **Settings.** The same file drives "the settings leave the opacity out, make it larger, show only the swatches, leave the value to the app, and take it out of the tab order".

## Gotchas

- A drag moves the thumb at the next frame, so poll the value.
- A press gives the area no focus. Focus it before a key.
- `onChange` gives the text of a swatch as it is, and `onChangeEnd` gives it in `format`.
- `verify-component-spec` holds the parts and props.
