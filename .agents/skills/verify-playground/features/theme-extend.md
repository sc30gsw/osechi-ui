# Looks and sizes of the app's own

A theme gives `Button` and `IconButton` a danger look and an `xxl` size through `Button.extend` and `IconButton.extend`.

## Sub-features

- `theme-extend-look`: `mod="danger"` turns a button red, at rest and under the pointer.
- `theme-extend-size`: `size="xxl"` makes a button 64 px high.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Looks and sizes of the app's own` section below the theme sections.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Own look and size.** `apps/playground/tests/theme-extend.e2e.ts` drives "a look and a size of the app's own change only the buttons that ask for them" and reads the colour and the height of a plain, a red and a large red button of each component.

## Gotchas

- `variant` takes only the library's own names, so the app names its look with `mod`.
