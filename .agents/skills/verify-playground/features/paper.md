# Paper

A `Paper` renders a surface that groups content on the page, with `shadow`, `radius` and `withBorder`.

## Sub-features

- `paper-live`: the surface. Each switch, `Shadow`, `Border` and `Square corners`, changes one prop of it.
- `paper-link`: a second `Paper` inside it, rendered as a link with no prop of the first.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Paper` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/paper.e2e.ts` drives "the surface gains a shadow, a border and square corners as each is switched on, the link inside keeps its own look, and the keyboard shows a ring on it": it hides the rest of the page, captions the state before and after each switch, and reads the shadow, border width, radius and outline of both.
- **A link under the mouse and pressed.** Move the mouse onto the inner Paper, hold the button down, and let go. `apps/playground/tests/paper.e2e.ts` drives "a Paper that is a link turns grey under the mouse and shrinks while it is pressed, and the Paper around it does neither".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full prop, variable and look contracts; this drive proves them live on the hydrated playground page.
