# SemiCircleProgress

A `SemiCircleProgress` draws how much of something is done or used as a half circle, with a label inside it.

## Sub-features

- `semi-circle-progress-live`: one half circle at 40%. Each switch, `Fill 80%`, `Empty at 0`, `Hang down`, `Fill from the right`, `Label in the middle`, `Thick stroke`, `Larger`, `Own colours`, `Move for 800 ms` and `Decoration only`, changes one prop of it. `Decoration only` also takes its name away.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `SemiCircleProgress` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/semi-circle-progress.e2e.ts` drives "the buttons after it hydrate, and each one changes the drawing, checked with its prop off and then on": it hides the rest of the page, captions the state before and after each switch, and reads the filled share, the colours, the turn, the sizes and where the label sits.

## Gotchas

- The component is a `progressbar` that reads its value. The section gives it a name, and the drive finds it by both.
- `verify-component-spec` holds each prop, part and variable. This drive proves them on the hydrated page.
