# ColorSwatch

A `ColorSwatch` shows one colour, and a user can press it when it is a button.

## Sub-features

- `color-swatch-choice`: a swatch that is a button chooses its colour, by pointer and by keyboard.
- `color-swatch-see-through`: a translucent colour shows a checkerboard behind it.
- `color-swatch-forced-colours`: under forced colours the checkerboard stays, in the palette's own colours.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorSwatch` section. The three round swatches choose the colour of the large one.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choosing a colour.** Press `Blue`, then press Enter on `Green`, then check `See-through`, and read the name and the colour of the large swatch. `apps/playground/tests/color-swatch.e2e.ts` drives "a pressed swatch gives its colour to the large one, and See-through makes each colour translucent".
- **A swatch under the mouse and pressed.** Move the mouse onto `Blue`, hold the button down, and let go. `apps/playground/tests/color-swatch.e2e.ts` drives "a swatch that is a button grows under the mouse and shrinks while it is pressed".
- **Forced colours.** Check `See-through`, force the system's colours in a light and in a dark palette, and read the squares of the large swatch. The same file drives "with forced colours and a dark palette the checkerboard stays, in squares that the text of the swatch stands out from", and the same for a light one.

## Gotchas

- A swatch tells a screen reader nothing about its colour. The section names each one with `aria-label`.
- `verify-component-spec` holds each prop. This drive proves the choice on the hydrated page.
