# OverflowList

An `OverflowList` shows as many items as fit in its width, and one element that stands for the rest.

## Sub-features

- `overflow-list-width`: more or fewer items are shown as the list gets wider or narrower.
- `overflow-list-rows`: the items may take more than one row.
- `overflow-list-collapse`: the first items are taken away in place of the last.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `OverflowList` section. The button that ends the row shows the other teas, and the buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Fitting.** Press each button and read the list. `apps/playground/tests/overflow-list.e2e.ts` drives "shows those that fit, and the rest behind a button".

## Gotchas

- The server shows every item, or the `maxVisibleItems` first ones, since it knows no width. The list measures before the browser paints the first frame after the page runs.
- `verify-component-spec` holds the counts in three engines. This drive proves them on the hydrated page.
