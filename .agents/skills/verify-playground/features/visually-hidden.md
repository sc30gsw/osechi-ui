# VisuallyHidden

A `VisuallyHidden` renders text that a screen reader reads and the page does not show, such as the name of a button that holds only an icon.

## Sub-features

- `visually-hidden-name`: a button that shows only a heart is named by the hidden label inside it.
- `visually-hidden-unstyled`: the same label given `unstyled` shows beside the heart.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Visually hidden` section below `CloseButton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Hidden and shown label.** Read the width of the unstyled label, then of the hidden one, and focus the button that the hidden label names. `apps/playground/tests/visually-hidden.e2e.ts` drives "is found by its label's name while the label takes one pixel, and shows the label when it is unstyled".

## Gotchas

- `verify-component-spec` holds each prop and the computed style. This drive proves the name on the hydrated page.
