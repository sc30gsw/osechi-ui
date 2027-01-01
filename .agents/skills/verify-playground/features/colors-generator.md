# Colours from one colour

`@osechi/colors-generator` makes the ten shades of a theme colour out of one colour. The section types a brand colour, makes its shades with `generateColorFormats`, and gives them to the theme of a provider as the palette `brand`.

## Sub-features

- `generate-typed`: a typed colour changes the ten swatches and paints the solid Button in that colour, with `baseShade` at 6.
- `generate-auto`: without `baseShade` the green lands on shade 3, and the Button is drawn in the darker shade 6.
- `generate-turned`: `hueShift` turns the lighter shades one way and the darker ones the other, and leaves the brand colour as it was.

## How to get to it (user POV)

- Follow the `Colours from one colour` link, or scroll to the section below `Theme colours`.
- Type a colour in `Brand colour`, and tick `Pick the shade by lightness` or `Turn the hue by 60 degrees`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Type, pick, turn.** `apps/playground/tests/colors-generator.e2e.ts` drives "a typed colour paints the Button, the lightness picks another shade, and the hue turns".

## Gotchas

- The section keeps the last colour of six digits while a half-typed one is in the input.
- A Button's background has a transition, so the test finishes the element's animations before it reads the colour.
