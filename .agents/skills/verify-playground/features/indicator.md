# Indicator

An `Indicator` marks its children with a dot, a count or a status at one of nine places.

## Sub-features

- `indicator-max-value`: `Many` gives a label over `maxValue`, which shows as `99+`.
- `indicator-position`: `Bottom start` moves the label to the other corner.
- `indicator-square`: `Square` gives it a size, a radius and an offset.
- `indicator-zero`: `Zero` takes a label of 0 away with `showZero={false}`.
- `indicator-border`: `Border` draws a line of the page's colour around the label.
- `indicator-processing`: `Processing` sends rings out from the label.
- `indicator-disabled`: `Disabled` leaves the button alone.
- `indicator-unstyled`: `Unstyled` leaves the label in the flow of the page.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Indicator` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** Read the text, the place, the border and the rings on both sides of each switch. `apps/playground/tests/indicator.e2e.ts` drives "shows a plus sign over its highest number, moves to another corner, turns square, takes a border and a pulse, and goes away when it is 0 or disabled".

## Gotchas

- `verify-component-spec` holds each prop, all nine places in both writing directions and reduced motion. This drive proves the count on the hydrated page.
