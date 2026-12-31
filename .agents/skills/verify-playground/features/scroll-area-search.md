# Search a ScrollArea with the keyboard

A search field narrows a list in a `ScrollArea.Autosize`, and the arrow keys move through it while the focus stays in the field.

## Sub-features

- `scroll-area-search-keys`: the up and down arrows move the active option and scroll it into view through `viewportRef`, and Enter chooses it. A click chooses an option and makes it active, and leaves the focus where it was.
- `scroll-area-search-height`: the area is at most 150 px high and gets smaller with fewer results.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Search a ScrollArea with the keyboard` section beside `ScrollArea`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Keys and search.** `apps/playground/tests/scroll-area-search.e2e.ts` drives "the arrow keys keep the active option in view, and a search makes the area smaller".

## Gotchas

- The options never take the focus. The active one has `aria-selected="true"`, and the field names it with `aria-activedescendant`.
