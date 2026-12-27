# Mark

A `Mark` puts a colour behind a piece of text inside a sentence.

## Sub-features

- `mark-schemes`: a palette takes one shade in the light scheme and another in the dark.
- `mark-text`: the text is black or white, by how light the colour is.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Mark` section. The buttons under it change the colour of the two marks above.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Colour of a mark.** Press `teal`, then `#000080`, then `yellow`, and read the background and the text of the light and the dark mark. `apps/playground/tests/mark.e2e.ts` drives "changes its colour in both schemes, and its text turns white on a dark colour".

## Gotchas

- `verify-component-spec` holds each prop. `packages/core/tests/mark.browser.test.tsx` holds the 4.5:1 contrast of every palette, shade and translucent colour. This drive proves the change on the hydrated page.
