# Tilt

A `Tilt` turns its content towards the pointer, and its layers move at different depths.

## Sub-features

- `tilt-pointer`: the content turns towards the pointer and lies flat again when it leaves.
- `tilt-glare`: a light on the content follows the pointer.
- `tilt-stays`: with `resetOnLeave={false}` the content stays as the pointer left it.
- `tilt-afar`: with `trackWindow` the content follows the pointer over the whole page.

## How to get to it (user POV)

- Open the playground root page `/`, scroll to the `Tilt` section and move the mouse over the card. The buttons under it change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The pointer.** Move the mouse over the card and press each button. `apps/playground/tests/tilt.e2e.ts` drives "turns, lies flat again, and follows its settings".

## Gotchas

- With reduced motion asked for in the system, nothing turns.
- A finger that drags does not turn the card. A tap turns it until the next tap elsewhere. Where the browser reports the device's orientation, the card follows that instead of the pointer.
- `verify-component-spec` holds the angles in three engines. This drive proves them on the hydrated page.
