# RangeSlider

A `RangeSlider` lets a user choose two numbers on one track. The section holds a price range that the app keeps, a time slot that only takes its marks, a range of floors from the bottom up, and a number of rooms in a form.

## Sub-features

- `range-slider-drag`: a drag moves its thumb, pushes the other one along, and tells the app once at the release.
- `range-slider-keys`: the keys move the thumb that has the focus, and Home and End stop at the other one.
- `range-slider-settings`: a thumb that stops at the other one, the bar on the two sides, a slider that is switched off, and only the marks.
- `range-slider-thin`: the thin look keeps both values, and a drag moves one round thumb.
- `range-slider-form`: two thumbs on one value come apart either way, and the form gets both values.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `RangeSlider` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** Press the thumb of the lowest price, move it up to the highest and release. `apps/playground/tests/range-slider.e2e.ts` drives "a drag moves its thumb, pushes the other one along, and tells the app once at the release".
- **Keys.** The same file drives "the keys move the thumb that has the focus, and Home and End stop at the other one".
- **Settings.** The same file drives "the settings stop a thumb at the other one, fill the sides, and switch it off".
- **Thin.** The same file drives "the thin look keeps both values, and a drag moves one thumb".
- **Form.** The same file drives "two thumbs on one value come apart either way, and the form gets both values".
- **Agent.** On the development page, ask an agent to move the thumb of the dearest room. `apps/playground/tests/dev/agent-moves-sliders.e2e.ts` drives "moves one thumb of a RangeSlider".

## Gotchas

- The prices keep at least 20 and at most 120 between them, in hundreds of yen.
- The form gets the values before `scale`: rooms, where the thumbs say square metres.
- `verify-formal-range-slider` holds which thumb moves and where to, and `verify-component-spec` the parts and props.
