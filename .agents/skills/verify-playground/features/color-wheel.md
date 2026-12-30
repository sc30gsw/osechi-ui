# ColorWheel

A `ColorWheel` lets a user choose the hue of a paint on a ring, which a swatch beside it shows.

## Sub-features

- `color-wheel-drag`: a drag round the ring changes the hue, and tells the app once at the release.
- `color-wheel-keys`: the keys move the thumb and go round the ring.
- `color-wheel-settings`: other tones, a thicker ring, no thumb and disabled.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorWheel` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press the ring, go round it and release. `apps/playground/tests/color-wheel.e2e.ts` drives "a drag round the ring changes the hue, and tells the app once at the release".
- **Keys.** The same file drives "the keys move the thumb and go round the ring".
- **Settings.** The same file drives "the settings change the ring and the thumb, and disabled keeps the user out".

## Gotchas

- 0° is at the top, and the hue grows clockwise.
- A press inside the ring counts too: only the angle from the centre matters.
- A press moves focus to the root, and the next key moves it to the thumb.
- `verify-component-spec` holds the parts and props.
