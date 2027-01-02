# Data grid

The `Data grid` section draws its own `<table>` from `createDataGrid` in `@osechi/data-grid`: a list of parts with a box to select each one, buttons that change the records, and a count of the cells drawn so far. The `Data grid component` section shows people in `DataGrid`, with a control for its look, a button that pays one of them and an output that names the row pressed last.

## Sub-features

- `data-grid-edit` changes one record among a thousand and draws no cell again.
- `data-grid-select` keeps a row selected while the records change their order, and leaves a row as it was after two toggles in one press.
- `data-grid-component` draws the records in `DataGrid`, writes to one cell for a change of one record, and changes its look at once.
- `data-grid-sort` sorts the people by a press on a header, or by several with Shift, and moves a row whose sorted value changes.
- `data-grid-row-selection` selects invoices with boxes, a click on a row, Ctrl and Shift, and never one that may not be selected.
- `data-grid-pages` shows people in pages, selects the rows of one page, numbers the rows over all pages, and shows the first page again after a sort or a new person.
- `data-grid-filters` filters people by a search, a city and a least balance, and shows the first page again.
- `data-grid-exports` saves the rows as CSV or for Excel, prints them and copies them, all of them or the selected ones.
- `data-grid-widths` changes the width of a column by a drag of its edge, on release or at once, and fits the columns to what they show.
- `data-grid-row-order` moves a row by a drag of its handle and by the keys, and puts it back with Escape.
- `data-grid-toolbar` searches from a toolbar, and shows a bar for the chosen rows in its place, under the grid or at the bottom of the window.
- `data-grid-pins` keeps the header, a column at each side and a row in view while the grid scrolls.
- `data-grid-expansion` opens a row to show more about it, and shows the folders under a folder.
- `data-grid-footer` goes to another page and chooses the page size, in a wide grid and in one as wide as a phone.
- `data-grid-conditions` filters by a chip of texts, by one of options and by one that is on or off, and clears one chip and all of them.
- `data-grid-row-keys` moves focus over the rows with the arrow keys, Home and End, presses one with Enter, and keeps one row the tab stop when the one with focus goes.

## How to get to it (user POV)

- Read the section under the heading `Data grid` on the playground root page `/`.
- Choose `1000` under `Records`, press `Receive one Part 3`, and read `Cells drawn`.
- Tick a part and press `Reverse the order`.
- Under `Data grid component`, press `Pay Person 3`, choose a size, tick a setting and press a row.
- Press `Balance` in the header, press `Pay Person 3`, then hold Shift and press `City`.
- Under `Choice of invoices`, press two boxes with Shift held for the second, press a row, then tick `One row at most`.
- Under `People in pages`, press the box of the header, press `Next page`, choose `10` under `Rows on a page`, press `Balance` and press `Add a person`.
- Under `Data grid filters`, choose `Osaka` under `City of the people`, type `200` under `Least balance`, then type `oska` under `Search the people` and tick `Letters can be left out`.
- Under `Data grid exports`, press `Total` twice, tick two rows and `Only the selected rows`, then press `Save as CSV` and `Print`.
- Under `Data grid column widths`, drag the right edge of `Name`, tick `Change the width during the drag` and drag it again, then press `Fit the columns`.
- Under `Data grid row order`, drag the handle of a song down, press Escape during another drag, then press Space on a handle, Down and Space.
- Under `Data grid with a toolbar`, type `person 1` under `Find a person`, empty it, press two boxes and press `Pay the chosen people`. Then choose `Under the grid` and `At the bottom of the window` with a box pressed.
- Under `Data grid pins`, choose `start` under `Side of the names`, `end` under `Side of the balances` and `top` under `Place of person 5`, then scroll the grid both ways.
- Under `Data grid expansion`, press `Expand row` of the second person, tick `Tint the open rows`, then press `Expand row` of `src` in the folders and untick `Lines between the folders`.
- Under `Data grid with a footer`, press `2`, choose `25 / page`, then choose `As wide as a phone` and press the arrow to the next page.
- Under `Data grid with filter chips`, press `Name` and type, press `City` and choose two cities, press `Paid`, then press the cross of `City` and `Clear filters`.
- Press Tab until a row has focus, press Down, End, Enter and Delete, then Escape.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Edit.** `apps/playground/tests/data-grid.e2e.ts` drives "an edit among a thousand records changes one cell and draws no other": the text of the row changes and the output `Cells drawn` does not.
- **Selection.** `apps/playground/tests/data-grid.e2e.ts` drives "a selected row stays selected while the records change their order".
- **Component.** `apps/playground/tests/data-grid-component.e2e.ts` drives "a payment among a thousand people writes to one cell", "the look of a grid follows its settings", "a grid with its own colours calls back for a cell and for a row pressed twice" and "a press on a row names its record".
- **Sort.** `apps/playground/tests/data-grid-component.e2e.ts` drives "a press on a header sorts the people, and a payment moves a row" and "the keys sort by one column and then by a second".
- **Row selection.** `apps/playground/tests/data-grid-component.e2e.ts` drives "boxes, clicks and Shift select invoices, but not one that may not be selected".
- **Pages.** `apps/playground/tests/data-grid-component.e2e.ts` drives "people in pages: the box takes the page, numbers go on, and a sort shows the first page".
- **Filters.** `apps/playground/tests/data-grid-filters.e2e.ts` drives "a city and a least balance leave fewer people, and the first page comes back" and "a search looks in every column, and can leave letters out".
- **Exports.** `apps/playground/tests/data-grid-exports.e2e.ts` drives "the rows are saved in the order of the sorting, all of them or the selected ones" and "a print opens a window with the rows, and it closes when the print is over".
- **Widths.** `apps/playground/tests/data-grid-widths.e2e.ts` drives "a drag of the edge of a header shows a guide, and the width changes on release" and "the width changes during the drag, and the columns fit what they show".
- **Row order.** `apps/playground/tests/data-grid-row-order.e2e.ts` drives "a drag of a handle moves a song, and Escape puts it back" and "the keys move a song, which keeps the focus".
- **Toolbar.** `apps/playground/tests/data-grid-toolbar.e2e.ts` drives "a search leaves fewer people, and the bar takes the toolbar's place while rows are chosen" and "a floating bar leaves the search on show, and its cross clears the choice".
- **Pins.** `apps/playground/tests/data-grid-pins.e2e.ts` drives "a pinned column stays while the others scroll under it", "the header stays only while it is asked to" and "a pinned row stays over or under the others".
- **Expansion.** `apps/playground/tests/data-grid-expansion.e2e.ts` drives "a button opens a row to show more about a person" and "a folder shows the folders under it, and lines join them".
- **Footer.** `apps/playground/tests/data-grid-footer.e2e.ts` drives "a page number shows its rows, and another size shows more of them" and "a grid as wide as a phone names the page in place of the numbers".
- **Filter chips.** `apps/playground/tests/data-grid-conditions.e2e.ts` drives "a chip of texts filters by what is typed and by the way to compare", "a chip of numbers compares with the number typed, and shows the range of its column", "a chip of options holds several cities, its search leaves fewer, and one press clears all" and "a chip of one option closes at a choice, and a chip alone forgets what it held".
- **Row keys.** `apps/playground/tests/data-grid-component.e2e.ts` drives "the keys move over the rows, and one row stays the tab stop when the one with focus goes".

## Gotchas

- `packages/data-grid/tests` holds the table against one made new from the same records, for generated edits that the section has no control for.
