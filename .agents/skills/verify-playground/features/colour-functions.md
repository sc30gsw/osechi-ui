# Colour functions

A consumer types a colour and the page reads it with the library's colour functions: its channels, a darker and a lighter colour, the colour at half opacity, its luminance, and whether it is light.

## Sub-features

- `colour-functions-read` reads `#12B886` as 18, 184, 134, 1, darkens and lightens it by 20%, gives it an alpha of 0.5 and measures a luminance of 0.36.
- `colour-functions-syntax` reads an `hsla()` colour as 96, 32, 96, 0.75.
- `colour-functions-oklch` reads `oklch(0.5 0.1 250)` as 50, 102, 154, 1, with a luminance of 0.13, so it is not light.
- `colour-functions-capitals` reads `RGB(18 184 134)` as 18, 184, 134, 1.
- `colour-functions-nothing` reads a text that is no colour as opaque black.

## How to get to it (user POV)

- Follow the `Colour functions` link, or scroll to the `Colour functions` section.
- Type a colour in `Colour to read`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/colour-functions.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Type, read, retype.** `colour-functions.e2e.ts` drives "a colour the user types is read by toRgba, darkened, lightened, given an alpha and measured, its function's name in any case, an oklch() colour among them, and a text that is no colour reads as opaque black".

## Gotchas

- The outputs are `<output>` elements named after the function, so the test reads each by its label.
- The drive starts with the case a user describes first: type a colour and see its channels.
