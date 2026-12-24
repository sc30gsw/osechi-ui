# Title

A `Title` renders a heading, `h1` to `h6` by its `order`, in the theme's headings font, with `size`, `lineClamp` and `textWrap`.

## Sub-features

- `title-live`: a heading in a narrow box, inside a provider for this section. Each switch, `Order 3`, `Size h4`, `Size 48`, `Clamp to one line` and `Balance the lines`, changes one prop of it, and `Theme the headings` gives the provider a theme with a font, a weight and an `h1` size for the headings.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Title` section below the `Button` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop and the theme off, on, then off.** `apps/playground/tests/title.e2e.ts` drives "changes its look with each prop and with the theme, checked off, on, and off again": it reads the element, `data-order`, the font size, line height, weight, number of lines, wrapping and font of the live heading on both sides of each switch.

## Gotchas

- `verify-component-spec` holds every prop, value and `--title-*` variable. This drive proves them on the hydrated page.
