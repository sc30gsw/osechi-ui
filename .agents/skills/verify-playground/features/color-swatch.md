# ColorSwatch

A `ColorSwatch` shows one colour, and a user can press it when it is a button.

## Sub-features

- `color-swatch-choice`: a swatch that is a button chooses its colour, by pointer and by keyboard.
- `color-swatch-see-through`: a translucent colour shows a checkerboard behind it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorSwatch` section. The three round swatches choose the colour of the large one.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choosing a colour.** Press `Blue`, then press Enter on `Green`, then check `See-through`, and read the name and the colour of the large swatch. `apps/playground/tests/color-swatch.e2e.ts` drives "a pressed swatch gives its colour to the large one, and a see-through colour shows the squares behind".

## Gotchas

- A swatch tells a screen reader nothing about its colour. The section names each one with `aria-label`.
- `verify-component-spec` holds each prop. This drive proves the choice on the hydrated page.
