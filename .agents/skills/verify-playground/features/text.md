# Text

A `Text` renders a paragraph or a span in the library's font, with `size`, `truncate`, `lineClamp`, `inline`, `inherit`, `variant` with `gradient`, and `textWrap`.

## Sub-features

- `text-live`: a sentence in a narrow box that has a serif font, a size, a weight and a line height of its own. Each switch, `Size xl`, `Cut at the end`, `Cut at the start`, `Clamp to two lines`, `Inline`, `Inherit from the box`, `Gradient`, `Balance the lines` and `As a span`, changes one prop of it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Text` section below the `Button` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, on, then off.** `apps/playground/tests/text.e2e.ts` drives "changes its look with each prop, checked with the prop off, on, and off again": it reads the element, the font size, line height, weight, number of lines, direction, background image and wrapping of the live text on both sides of each switch.
- **The side of the cut.** `apps/playground/tests/text.e2e.ts` drives "cuts at the start by the dir of the page, whatever its language": it turns `Cut at the start` on, writes `dir` and `lang` on the page, and reads the direction and the alignment of the live text. It reads the production stylesheet, which the app's build has minified.

## Gotchas

- `verify-component-spec` holds every prop, value and `--text-*` variable. This drive proves them on the hydrated page.
