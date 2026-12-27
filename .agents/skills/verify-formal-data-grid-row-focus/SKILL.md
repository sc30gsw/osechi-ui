---
name: verify-formal-data-grid-row-focus
description: Model-checks with TLC, on a hand-written TLA+ model, which row of a DataGrid Tab reaches and where the arrow keys, Home, End and Escape move focus, for up to four rows that come, go and change with the page, replays every step of the model's state graph against the kernel in packages/data-grid/src/internal-row-focus-states.ts that DataGrid calls, and against the built DataGrid in the browser project. Use when a change edits packages/data-grid/src/internal-row-focus.ts, packages/data-grid/src/internal-row-focus-states.ts, packages/data-grid/src/internal-attributes.ts, how DataGrid draws a row, formal/data-grid-row-focus, tests/formal-data-grid-row-focus-differential.test.ts, tests/support/formal-data-grid-row-focus-successors.ts, packages/data-grid/tests/row-focus-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal data grid row focus

## The promise

The rows of a `DataGrid` are one tab stop. The row with focus is the tab stop, and stays it after focus leaves. When that row goes, the first row takes over until it comes back. A key moves focus to a row that is shown, and of the keys the grid hears only Escape takes focus away from the rows.

`formal/data-grid-row-focus/DataGridRowFocus.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `DataGridRowFocus.cfg`. The model names each row that a key reaches as the nearest member of a set, where the kernel in `packages/data-grid/src/internal-row-focus-states.ts` steps through a list, so the two do not share a mistake. `tests/formal-data-grid-row-focus-differential.test.ts` ties them, and `packages/data-grid/tests/row-focus-model.browser.test.tsx` ties the model to the built grid.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/data-grid/src/internal-row-focus-states.ts`: `rowReachedBy`, `tabStopOf` | The pure kernel that finds the row a key reaches and the tab stop. |
| `packages/data-grid/src/internal-row-focus.ts`, `packages/data-grid/src/internal-attributes.ts` | The attributes and handlers that a row gets, which the browser replay drives. |
| `formal/data-grid-row-focus` | The model `DataGridRowFocus.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-data-grid-row-focus-differential.test.ts`, `tests/support/formal-data-grid-row-focus-successors.ts` | The kernel replay, and the number of states pinned, 112. |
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

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The grid has up to four rows, in one order.

## What this does not check

- A row that changes its place while it has focus: WebKit then takes focus off it, and nothing gives it back.
- A control inside a row, a grid inside a cell and Enter, which `packages/data-grid/tests/row-focus.browser.test.tsx` and the spec entries of `DataGrid` hold.
- The browser's own Tab key, which `apps/playground/tests/data-grid-component.e2e.ts` presses.
