# Divider

A `Divider` draws a line between two pieces of content, horizontal or vertical, with `size`, `color`, `variant` and a `label` that `labelPosition` places on the line.

## Sub-features

- `divider-live`: the line between two ways to sign in. Each switch, `Label`, `Label on the left`, `Label on the right`, `Dashed`, `Dotted`, `Thick`, `Teal` and `Upright`, changes one prop of it.
- `divider-with-link`: a line whose label is a link.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Divider` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/divider.e2e.ts` drives "a line separates two ways to sign in, a label names it, and each prop changes how it is drawn": it hides the rest of the page, captions the state before and after each switch, and reads the line's thickness, style and colour, which sides of the label it runs on, its orientation, and the name that the label gives the separator.
- **A link on the line.** The same file drives "a link on the line takes the focus, and its line is no separator".

## Gotchas

- A separator may hold nothing that takes the focus, so the line with a link has `role="presentation"`. Find it by its test id.
- An `Upright` line shows no label, so `Label` changes nothing on it.
- With no label the separator has no name, so find it by its role alone.
- `verify-component-spec` and `verify-visual-spec` hold the full prop, part and `--divider-*` contract; this drive proves it live on the hydrated playground page.
