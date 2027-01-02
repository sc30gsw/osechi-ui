# Slider

A `Slider` lets a user choose a number on a track. The section holds a water temperature that the app keeps, a taste that starts from the middle, a strength from the bottom up, the water in a pot, and a tin size in a form.

## Sub-features

- `slider-drag`: a drag moves the thumb and its label, stops where the reach ends, and tells the app once at the release.
- `slider-ends`: the water in the pot goes in whole litres between 0.5 L and 3.4 L, and a drag to either end stops at exactly that end.
- `slider-keys`: the arrow keys, Page Up, Page Down, Home and End move the thumb.
- `slider-settings`: only the marks, the bar on the other side, and a slider that is switched off.
- `slider-thin`: the thin look keeps the value, and a drag and a key move its round thumb.
- `slider-scale`: the label, assistive technology and the form get the scaled value.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Slider` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press the thumb of the water temperature, move and release. `apps/playground/tests/slider.e2e.ts` drives "a drag moves the thumb with its label, stops where the reach ends, and tells the app once at the release".
- **Exact ends.** Drag the thumb of the water in the pot past each end. The same file drives "a drag to either end stops at exactly the least and the most, also when precision has no place for their decimals".
- **Keys.** The same file drives "the keys move the thumb by a step, ten steps and to either end".
- **Settings.** The same file drives "the settings hold it to its marks, fill the other side, and switch it off".
- **Thin.** The same file drives "the thin look keeps the value, and a drag and a key move its thumb".
- **Scale.** The same file drives "a scaled value is what the label, assistive technology and the form get".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent for a water temperature of 95, then of 72, which is between two steps. `apps/playground/tests/dev/agent-moves-sliders.e2e.ts` drives "moves a Slider, and is told that a value between two steps did not go in".

## Gotchas

- The track of the water temperature runs from 50 to 100, and the user reaches only 60 to 98.
- A drag moves the thumb at the next frame, so poll the value.
- `verify-formal-slider` holds the order of the calls, and `verify-component-spec` the parts and props.
