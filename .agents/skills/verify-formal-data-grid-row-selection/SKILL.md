---
name: verify-formal-data-grid-row-selection
description: Model-checks with tla-ts, on a model in TypeScript, which rows of a DataGrid are selected and where a range of Shift starts as boxes are pressed, rows are clicked, sorted and taken away, for four rows, with one row or several at a time, and replays every step of the model's state graph against the built DataGrid in the browser project. Use when a change edits packages/data-grid/src/internal-row-selection.ts, packages/data-grid/src/internal-selection-presses.ts, packages/data-grid/src/internal-utility-cell.tsx, formal/data-grid-row-selection, packages/data-grid/tests/row-selection-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal data grid row selection

## The promise

A press on a box selects its row or lets it go. With Shift, the press does the same to every row from the start of the range to the pressed one, in the order on the page. The start of a range is the last row pressed without Shift, and it stays while Shift presses follow. When that row is not shown, or none was pressed, the range starts at the last selected row, or at the pressed row when none is selected. A click on a row leaves only that row selected. A row that may not be selected never is, and a grid of one row at a time never has two.

`formal/data-grid-row-selection/DataGridRowSelection.tla.ts` is the model of that behaviour, and tla-ts checks its rules. TanStack Table holds the selection, so the model calls no code that ships. `packages/data-grid/tests/row-selection-model.browser.test.tsx` ties the model to the built grid.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/data-grid/src/internal-row-selection.ts` | What a press selects, and where a range starts. |
| `packages/data-grid/src/internal-selection-presses.ts`, `packages/data-grid/src/internal-utility-cell.tsx` | The boxes and the clicks on a row, which the browser replay drives. |
| `formal/data-grid-row-selection` | The model `DataGridRowSelection.tla.ts`, its chart setup `DataGridRowSelection.chart.ts` and its view `DataGridRowSelection.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/data-grid/tests/row-selection-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of all 4,008 steps. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-data-grid-row-selection
```

## What holds

- A row that may not be selected never is, also inside a range.
- A grid of one row at a time has at most one selected.
- A click on a row leaves one row selected.
- A range changes no row outside it, and keeps its start while that row is shown.
- A sort, and a row that leaves the page, keep the selection.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The grid has four rows, in three orders. One order leaves a row out.
- The app does not hold the selection. `packages/data-grid/tests/row-selection.browser.test.tsx` holds it and refuses it.

## What this does not check

- Rows inside a row, Space, and Ctrl or Command with a click, which `packages/data-grid/tests/row-selection.browser.test.tsx` holds.
- The area around a box that takes its press, which the same file and `apps/playground/tests/data-grid-component.e2e.ts` hold.
