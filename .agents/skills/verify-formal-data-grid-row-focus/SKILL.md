---
name: verify-formal-data-grid-row-focus
description: Model-checks with tla-ts, on a model in TypeScript, which row of a DataGrid Tab reaches and where the arrow keys, Home, End and Escape move focus, for up to four rows that come, go and change with the page, and replays every step of the model's state graph against the built DataGrid in the browser project. Use when a change edits packages/core/src/roving-items.ts, packages/data-grid/src/internal-row-focus.ts, packages/data-grid/src/internal-attributes.ts, how DataGrid draws a row, formal/data-grid-row-focus, packages/data-grid/tests/row-focus-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal data grid row focus

## The promise

The rows of a `DataGrid` are one tab stop. The row with focus is the tab stop, and stays it after focus leaves. When that row goes, the first row takes over until it comes back. A key moves focus to a row that is shown, and of the keys the grid hears only Escape takes focus away from the rows.

`formal/data-grid-row-focus/DataGridRowFocus.tla.ts` is the model of that behaviour, and tla-ts checks its rules. The behaviour comes from UI SDK, through `createRovingItems` of `packages/core/src/roving-items.ts`, so the model calls no code that ships. `packages/data-grid/tests/row-focus-model.browser.test.tsx` ties the model to the built grid.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/roving-items.ts`: `createRovingItems` | The tab stop and the keys of a list, on UI SDK. |
| `packages/data-grid/src/internal-row-focus.ts`, `packages/data-grid/src/internal-attributes.ts` | The attributes and handlers that a row gets, which the browser replay drives. |
| `formal/data-grid-row-focus` | The model `DataGridRowFocus.tla.ts`, its chart setup `DataGridRowFocus.chart.ts` and its view `DataGridRowFocus.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/data-grid/tests/row-focus-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step, from each state in which a row has had focus. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-data-grid-row-focus
```

## What holds

- A grid with rows has one tab stop, and a grid without rows has none.
- The row with focus is the tab stop.
- Tab goes back to the row that had focus last while that row is shown.
- An arrow key, Home or End keeps focus in the rows, and stops at the ends.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The grid has up to four rows, in one order. `packages/data-grid/tests/row-focus.browser.test.tsx` changes the order.
- UI SDK moves the tab stop in a task of its own after rows come or go. The replay reads the page once that task has run.

## What this does not check

- A row that changes its place while it has focus: WebKit then takes focus off it, and nothing gives it back.
- A control inside a row, a grid inside a cell and Enter, which `packages/data-grid/tests/row-focus.browser.test.tsx` and the spec entries of `DataGrid` hold.
- The browser's own Tab key, which `apps/playground/tests/data-grid-component.e2e.ts` presses.
