# Chip

A `Chip` is the browser's own checkbox or radio drawn as a pill, with a tick while it is on. `Chip.Group` holds the value of several: one of them, or an array with `multiple`.

## Sub-features

- `chip-meals`: three meals whose value the app holds. `Refuse the meal` makes the app keep its value.
- `chip-extras`: three things to bring, of which several can be on.
- `chip-seat`: a chip of its own in a form with a reset button. Each button after the chips changes one prop of it, and the line, light and size ones change the chips of the groups too.
- `chip-held`: a chip whose app never changes `checked`, and hears each press.
- `chip-own`: a group that holds its own class, and two chips of type `radio` that share a name.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Chip` section below `Switch`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Groups.** `apps/playground/tests/chip.e2e.ts` drives "a group of one follows a press and the arrow keys while the app takes them, and a group of several adds and takes out".
- **Looks and reset.** `apps/playground/tests/chip.e2e.ts` drives "each button after the chips changes the seat chip, and a reset of the form brings it back".
- **A press before the scripts arrive.** `apps/playground/tests/chip.e2e.ts` drives "a press before the page hydrates stays on a chip of its own, and a chip the app holds goes back".

## Gotchas

- The input lies over the whole chip, so a press goes to the input and never to the label under it.
