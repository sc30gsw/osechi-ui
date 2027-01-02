# CompareSlider

A `CompareSlider` lays two pictures of the same size over each other. A divider that people move shows one on each side.

## Sub-features

- `compare-slider-drag`: a press anywhere moves the divider there, and a drag takes it along.
- `compare-slider-keyboard`: the arrow keys, Home and End move the divider.
- `compare-slider-hover`: the divider follows the mouse without a press.
- `compare-slider-settings`: the divider stands upright or flat, slides slowly, loses its handle, or stays where it is.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `CompareSlider` section. The buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag, keys, hover and settings.** Drag the handle, press the keys, then press each button. `apps/playground/tests/compare-slider.e2e.ts` drives "moves its divider by a drag, by keys and by hover, and follows its settings".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent for a divider at 80. `apps/playground/tests/dev/agent-moves-sliders.e2e.ts` drives "moves the divider of a CompareSlider".

## Gotchas

- The setting buttons add up: a setting stays on until its button is pressed again.
- The mouse still stands over the picture after a drag. Turn `Follows the mouse` off before a case that reads the position.
