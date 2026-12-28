# Table

A `Table` shows rows and columns, from its parts or from `data`. `Table.ScrollContainer` scrolls a table that is wider than the page or taller than its own height.

## Sub-features

- `table-live`: a table built from its parts, with a caption, a header, four rows and a footer. `Transparent` takes away the tray and the card. `Line around`, `Column lines`, `No row lines` and `Green lines` change its lines. `Stripes`, `Second row first` and `Yellow stripes` fill every other row. `Fill on hover` and `Blue on hover` fill the row under the pointer. `More space`, `Even digits`, `Fixed columns` and `Caption on top` change `horizontalSpacing` and `verticalSpacing`, `tabularNums`, `layout` and `captionSide`.
- `table-scroller`: a longer table in a `Table.ScrollContainer`. `Header stays` keeps its header in view, `Lower header` keeps it 8 px lower, and `Browser scrollbars` changes `type` to `native`.
- `table-vertical`: a table whose first column names its rows, with `variant="vertical"`.
- `table-data`: a table made from `data`. `Second harvest` gives it other data with one more row.
- `table-renderer`: a table whose rows `Table.DataRenderer` makes from `data`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Table` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each look off, then on.** `apps/playground/tests/table.e2e.ts` drives "a table changes its look, its lines, its stripes and the fill of the row under the pointer": it hides the rest of the page, captions the state before and after each switch, and reads the colours and the lines.
- **The header stays.** The same file drives "a header that stays is over the rows that scroll under it, in both looks and with both kinds of scrollbar".
- **Other data.** The same file drives "a table from the server takes other data and keeps the rows that stay".

## Gotchas

- `Browser scrollbars` replaces the element that scrolls. Find it again after the switch.
- A row takes its fill on hover only where the pointer can hover. An emulated phone shows none.
