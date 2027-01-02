# HueSlider and AlphaSlider

A `HueSlider` and an `AlphaSlider` let a user choose the hue and the opacity of an ink, which a swatch beside them shows.

## Sub-features

- `color-sliders-drag`: a drag changes the colour while it lasts, and tells the app once at the release.
- `color-sliders-keys`: the arrow keys, Home and End move the thumb.
- `color-sliders-settings`: a larger thumb, a value that the app does not take, and sliders out of the tab order.
- `color-sliders-look`: the thin look keeps both values, and a drag moves the thumb that stands out of its track.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `HueSlider and AlphaSlider` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press a slider, move and release, and read the swatch. `apps/playground/tests/color-sliders.e2e.ts` drives "a drag on each slider changes the colour, and tells the app once at the release".
- **Keys.** The same file drives "the keys move the thumb by a twentieth and to either end".
- **Settings.** The same file drives "the settings make it larger, leave the value to the app, and take it out of the tab order".
- **Thin.** The same file drives "the thin look keeps both values, and a drag moves the thumb".
- **Agent.** On the development page, ask an agent for a hue and an opacity. `apps/playground/tests/dev/agent-moves-sliders.e2e.ts` drives "moves a HueSlider and an AlphaSlider".

## Gotchas

- Neither slider keeps a value of its own: the thumb moves only when the app writes `value`.
- A drag moves the thumb at the next frame, so poll the value.
- A press gives the slider no focus. Focus it before a key.
- `verify-component-spec` holds the parts and props.
