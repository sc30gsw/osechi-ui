# Marquee

A `Marquee` moves its children in a row or a column without an end.

## Sub-features

- `marquee-motion`: the children move, stop and turn with the settings.
- `marquee-focus`: with `pauseOnHover` it waits while the focus or the pointer is in it.
- `marquee-copies`: copies of the children fill the width, and a screen reader and the Tab key meet only the first.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Marquee` section. The buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The motion.** Press each button and watch the teas. `apps/playground/tests/marquee.e2e.ts` drives "moves, stops and turns with its settings".

## Gotchas

- With reduced motion asked for in the system, nothing moves.
- `verify-component-spec` holds the copies and the length of a round in three engines. This drive proves the motion on the hydrated page.
