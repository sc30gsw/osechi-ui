# Timeline

A `Timeline` shows steps along a line, and how many of them are reached.

## Sub-features

- `timeline-active`: the steps that are reached and the lines between them take the colour, from the start or from the end.
- `timeline-place`: a step that joins later takes its place, and the steps after it move on.
- `timeline-sides`: the times stand across the line from the texts, and every other step changes the two.
- `timeline-bullets`: the bullets grow and hold an icon.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Timeline` section. The first row of buttons moves the order on, and the second changes the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Steps and settings.** Press each button and read the list. `apps/playground/tests/timeline.e2e.ts` drives "moves on with each step, takes a step in between, and follows each setting".

## Gotchas

- The server does not know how many steps there are, so `data-last` and a count from the end appear once the page runs.
- `verify-component-spec` holds the places and the colours in three engines. This drive proves them on the hydrated page.
