# Code

A `Code` shows code inside a sentence, or with `block` in a box of its own that keeps the lines. `color` changes the background.

## Sub-features

- `code-live`: a command in a sentence. The switches `Block`, `Teal` and `Violet with white text` change its props. `Long line` gives a block one line that is wider than its box, and `tabindex={0}`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Code` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/code.e2e.ts` drives "a command sits in a sentence, a block keeps its lines and scrolls with the keyboard, and color changes the background": it hides the rest of the page, captions the state before and after each switch, and reads the element, its `dir`, its text and its colours, and how far the box has scrolled after the right arrow key.

## Gotchas

- `Block` replaces the element: the `code` becomes a `pre`. Find it by its test id after each switch.
