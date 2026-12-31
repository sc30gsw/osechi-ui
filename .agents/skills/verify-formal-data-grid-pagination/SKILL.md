---
name: verify-formal-data-grid-pagination
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/data-grid/src/internal-page-decisions.ts, which page a DataGrid shows as you go to the next page and back, sort, and the app adds and removes rows or gives a page another size, with autoResetPageIndex on and off, and replays every step of the model's state graph against the built DataGrid in the browser project. Use when a change edits packages/data-grid/src/internal-page-decisions.ts, packages/data-grid/src/internal-pagination.ts, how DataGrid numbers its rows, formal/data-grid-pagination, packages/data-grid/tests/pagination-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal data grid pagination

## The promise

While a `DataGrid` has rows, the page it shows has at least one of them. New records or another order show the first page again, unless `autoResetPageIndex` is `false`. Then the page stays while it has rows, and the last page shows when it has none. A new `pageSize` keeps the first row of the page in view.

When this breaks, a user sees an empty page of a grid that has rows, reads a sorted grid from its middle, or loses the row they were at.

`formal/data-grid-pagination/DataGridPagination.tla.ts` is the model of that behaviour, for up to five rows. It calls the kernel in `packages/data-grid/src/internal-page-decisions.ts`, through which the grid decides the page after a change, so tla-ts checks the model's rules on the code that ships. `packages/data-grid/tests/pagination-model.browser.test.tsx` takes every step from every state on a built grid and reads the page and the numbers of its rows.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/data-grid/src/internal-page-decisions.ts`: `pageAfterAChange` | The pure kernel that says which page shows after a change. |
| `packages/data-grid/src/internal-pagination.ts`: `followPages` | It hears of new rows, another order and a new size, and moves the page. Only the browser replay covers it. |
| `packages/data-grid/src/DataGrid.tsx` | The numbers of the rows go on over the pages. Only the browser replay covers it. |
| `formal/data-grid-pagination` | The model `DataGridPagination.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/data-grid/tests/pagination-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of all 197 steps. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-data-grid-pagination
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/data-grid-pagination/DataGridPagination.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the steps to take on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The app does not hold the page. `packages/data-grid/tests/pagination.browser.test.tsx` holds it and refuses it.
- No step goes to another page of a grid that has no rows.

## What this does not check

- `manualPagination`, `rowCount` and `pageCount`, which `packages/data-grid/tests/pagination.browser.test.tsx` holds.
- The rows that the box of the header selects, which `packages/data-grid/tests/page-view.browser.test.tsx` holds.
