# Data grid

The `Data grid` section draws its own `<table>` from `createDataGrid` in `@osechi/data-grid`: a list of parts with a box to select each one, buttons that change the records, and a count of the cells drawn so far.

## Sub-features

- `data-grid-edit` changes one record among a thousand and draws no cell again.
- `data-grid-select` keeps a row selected while the records change their order, and leaves a row as it was after two toggles in one press.

## How to get to it (user POV)

- Read the section under the heading `Data grid` on the playground root page `/`.
- Choose `1000` under `Records`, press `Receive one Part 3`, and read `Cells drawn`.
- Tick a part and press `Reverse the order`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Edit.** `apps/playground/tests/data-grid.e2e.ts` drives "an edit among a thousand records changes one cell and draws no other": the text of the row changes and the output `Cells drawn` does not.
- **Selection.** `apps/playground/tests/data-grid.e2e.ts` drives "a selected row stays selected while the records change their order".

## Gotchas

- `packages/data-grid/tests` holds the table against one made new from the same records, for generated edits that the section has no control for.
