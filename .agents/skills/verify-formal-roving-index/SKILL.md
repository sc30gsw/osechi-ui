---
name: verify-formal-roving-index
description: Model-checks with TLC, on a hand-written TLA+ model, which item of a createRovingIndex group Tab reaches, where the arrow keys, Home and End move focus and what onFocusChange is told, for a list that goes round, a list that ends and a grid, with items that come, go and are disabled, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-roving-decisions.ts that createRovingIndex calls, and against the primitive itself in the browser project. Use when a change edits createRovingIndex, packages/primitives/src/internal-roving-decisions.ts, packages/primitives/src/internal-controllable.ts, formal/roving-index, tests/formal-roving-index-differential.test.ts, tests/support/formal-roving-index-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal roving index

## The promise

A group of `createRovingIndex` has one tab stop. Tab reaches an enabled item while the group has one. A key that moves focus moves the tab stop to the same item, and that item is enabled while the group has an enabled one. In a grid a key keeps its row or its column. When items go, or the tab stop's item is disabled, the tab stop moves to an item that serves and `onFocusChange` is told, while focus stays where it is.

`formal/roving-index/RovingIndex.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `RovingIndex.cfg`. The model says each target as the nearest member of a set, where the kernel in `packages/primitives/src/internal-roving-decisions.ts` walks the items, so the two do not share a mistake. `tests/formal-roving-index-differential.test.ts` ties them: from every state TLC reaches, the steps the kernel gives are the ones the model takes. `packages/primitives/tests/create-roving-index-model.browser.test.tsx` ties the model to the primitive: it takes every step on rendered buttons, and compares the tab stop, the focused item and the calls.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-roving-decisions.ts`: `moveOf`, `targetOf`, `settledIndex` | The pure kernel that names the move of a key, finds its target and settles an index that no longer serves. |
| `packages/primitives/src/create-roving-index.ts`: `createRovingIndex` | The primitive that steps the kernel, which the browser replay drives. |
| `packages/primitives/src/internal-controllable.ts`: `createControllable` | How the primitive holds the index and keeps a correction, uncontrolled. |
| `formal/roving-index` | The model `RovingIndex.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-roving-index-differential.test.ts`, `tests/support/formal-roving-index-successors.ts` | The kernel replay, and the number of states pinned, 3027. |
| `packages/primitives/tests/create-roving-index-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step, from each state whose items may change. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-roving-index
```

## What holds

- Tab reaches an enabled item while the group has one, and a group with items has a tab stop.
- In a list that goes round, the arrow key back undoes the arrow key forward.
- A grid's left, right, Home and End keep the row, and up and down the column.
- A tab stop that still serves stays when items come, go or change.
- Of the steps the model takes, only a key or a click asks for an index.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The group has up to four items, and the grid two columns.
- An engine focuses a button that a script clicks only when the script focuses it, so the replay focuses each button before its click.

## What this does not check

- `setFocusedIndex`, an index below the first item, an update that waits for data, `orientation`, `dir`, `activateOnFocus`, `initialIndex`, a controlled index and the item's own handlers, which `packages/primitives/tests/create-roving-index.browser.test.tsx`, `packages/primitives/tests/internal-roving-decisions.test.ts` and the spec entries of `createRovingIndex` hold.
- An item that leaves with its element while focus is on it, beyond the engine that drops focus to the body.
