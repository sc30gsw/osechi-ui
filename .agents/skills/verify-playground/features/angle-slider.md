# AngleSlider

An `AngleSlider` lets a user choose the direction of the wind on a compass with eight marks.

## Sub-features

- `angle-slider-drag`: a drag turns the thumb round the circle, and tells the app once at the release.
- `angle-slider-keys`: the keys move the thumb, go round the circle, and go from mark to mark where only the marks may be chosen.
- `angle-slider-settings`: a longer thumb, no number, read-only and disabled.
- `angle-slider-form`: `step` and `largeStep` move the value, and the form sends it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `AngleSlider` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press the circle, go round it and release. `apps/playground/tests/angle-slider.e2e.ts` drives "a drag turns the thumb round the circle, and tells the app once at the release".
- **Keys.** The same file drives "the keys go round the circle, and only to the marks when they are the only values".
- **Settings.** The same file drives "the settings change the thumb and the number, and keep the value from the user".
- **Form.** The same file drives "the step and the large step move the value, and the form sends it".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent for a wind of 180. `apps/playground/tests/dev/agent-moves-sliders.e2e.ts` drives "turns an AngleSlider".

## Gotchas

- 0° is at the top, and the angle grows clockwise.
- A press moves focus to the root, and the next key moves it to the thumb.
- `verify-component-spec` holds the parts and props.
