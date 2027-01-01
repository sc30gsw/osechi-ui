# Badge

A `Badge` shows a short label, such as a state or a count, in a small pill, with `size`, `color`, `variant`, `gradient`, `autoContrast`, `radius`, `circle`, `fullWidth`, `leftSection` and `rightSection`.

## Sub-features

- `badge-live`: one badge whose settings the switches below it change: `Large`, `Yellow colour`, `White text`, `Light`, `Dot`, `Gradient`, `Small radius`, `Left section`, `Right section`, `Full width` and `Circle`.
- `badge-variants` and `badge-sizes`: one badge for each variant and each size.
- `Badge as a link`: a badge whose root is a link.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Badge` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/badge.e2e.ts` drives "each setting changes the badge that shows a review state, and turning it off brings the badge back": it puts the dot in place of the left section, hides the rest of the page, captions the state before and after each switch, and reads the height, colours, dot, gradient, radius, sections and width of the badge.

## Gotchas

- `Gradient` wins over `Dot`, and `Dot` over `Light`, when more than one is on. While `Dot` shows its dot, `Left section` draws nothing. `White text` shows a difference only beside `Yellow colour`.
- `verify-component-spec` holds the full prop, part and `--badge-*` contract, and `verify-visual-spec` each variant's colours; this drive proves them live on the hydrated playground page.
