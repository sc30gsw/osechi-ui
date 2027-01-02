# Meter

A `Meter` shows an amount in a range that is known, such as how full a disk is. `low`, `high` and `optimum` tell which amounts are good, and the fill takes its colour from that.

## Sub-features

- `meter-disk`: less is better. The buttons under it change the amount, and its settings change the text, the size, the corners and the colour.
- `meter-battery`: more is better. It runs down as the disk fills up.
- `meter-room`: a range from 20 to 40 with its own text, which fills slowly.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Meter` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Amounts.** `apps/playground/tests/meter.e2e.ts` drives "fills to the amount and changes its colour with it" and reads the width of the fill, the tone of each meter and what a screen reader reads.
- **Settings.** The same file drives "takes its text, its size and its colour from its settings".

## Gotchas

- The fill takes 300 ms to a new amount, so poll its width after a press.
- `verify-component-spec` holds every prop. This drive proves it on the hydrated page.
