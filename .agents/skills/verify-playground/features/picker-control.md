# PickerControl

A `PickerControl` of `@osechi/dates` renders one month, quarter or year of a list as a button that shows its children and can be selected, part of a range or disabled.

## Sub-features

- `picker-control-press`: a press selects the control, `aria-pressed` says so, and a second press clears it.
- `picker-control-consumer-style`: the app's class and a style prop win over the look of the control.
- `picker-control-settings`: each setting of a control changes its look when switched on, and gives it back when switched off.
- `picker-control-range`: a range squares its inner ends in the reading direction.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PickerControl` section below `Day`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Selection.** Press March twice. `apps/playground/tests/picker-control.e2e.ts` drives "a press selects a PickerControl and tells it to assistive technology, and a second press clears it".
- **The app's own style.** Read the background and the padding of August. `apps/playground/tests/picker-control.e2e.ts` drives "the app's own class and a style prop win over the look of a PickerControl".
- **A range from right to left.** Read the corners of the three months of the range. `apps/playground/tests/picker-control.e2e.ts` drives "a range read from right to left rounds the right corners of its first PickerControl and the left corners of its last".
- **Settings.** Switch each checkbox on and off. `apps/playground/tests/picker-control.e2e.ts` drives one test for each setting, such as "disabled changes the look of a PickerControl when it is switched on, and gives the look back when it is switched off".

## Gotchas

- A selected control in a range has no `data-in-range`. Its square corners come from `firstInRange` and `lastInRange` alone.
- `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look of `PickerControl`.
