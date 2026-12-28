---
name: verify-formal-splitter
description: Model-checks with TLC, on hand-written TLA+ models, the sizes of three panes of createSplitter as handles move and panes collapse and expand, and one drag as two pointers press, move, release and cancel over a handle, replays every step of each model's state graph against the kernel in packages/primitives/src/internal-splitter-decisions.ts that createSplitter calls, and the drag against the primitive itself in the browser project. Use when a change edits createSplitter, packages/primitives/src/internal-splitter.ts, packages/primitives/src/internal-splitter-decisions.ts, packages/primitives/src/internal-splitter-sizes.ts, formal/splitter, tests/formal-splitter-differential.test.ts, tests/support/formal-splitter-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal splitter

## The promise

However handles move and panes collapse and expand, the panes of `createSplitter` fill the container, none is under its `min` unless it can collapse, and in percentages each collapse is told. A drag belongs to the pointer that pressed the handle: another one neither moves nor ends it, and each drag that starts ends once. Once the owner is gone, a handle still on the page starts none.

`formal/splitter/SplitterPanes.tla` and `formal/splitter/SplitterDrag.tla` are the hand-written TLA+ specifications of that behaviour. TLC checks every rule of their `.cfg`. They restate the kernel in `packages/primitives/src/internal-splitter-decisions.ts`, through which `createSplitter` decides each resize and each step of a drag. `tests/formal-splitter-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. `packages/primitives/tests/create-splitter.browser.test.tsx` ties the drag model to the primitive: it takes every step from every state with dispatched pointer events, and compares the callbacks, the active handle, the waiting frame and the size.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-splitter-decisions.ts`: `resizedPanes`, `collapsedPane`, `expandedPane`, `gripAfter` | The pure kernel that decides the sizes and whose drag it is. |
| `packages/primitives/src/internal-splitter-sizes.ts` | The units and the limits the kernel reads, in percentages. |
| `packages/primitives/src/internal-splitter.ts`: `createSplitterPanes` | The listeners, the frames and the callbacks, which the browser replay drives. |
| `formal/splitter` | The two models with their `.cfg`, their chart setups and their views. |
| `tests/formal-splitter-differential.test.ts`, `tests/support/formal-splitter-successors.ts` | The kernel replays, and the number of states pinned, 1530 and 84. |
| `packages/primitives/spec/createSplitter.ts` | Its entries for a disposed owner, which the drag model does not go past. |
| `packages/primitives/tests/create-splitter.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the drag's graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-splitter
```

## What holds

- The sizes keep their sum, and none is negative.
- Only a collapsible pane is ever under its `min`, and only while it is shut.
- A collapsible pane that a handle asks for all its space shuts, where the pane that grows may hold both sizes.
- `onCollapseChange` is told what the sizes say, and in percentages, the unit of the model, no pane shuts untold. In pixels a `collapse` can leave another flexible pane with no space, and it tells only the pane asked for. One that opens is told too, unless `collapse` of the pane beside it gave it the space.
- A collapsed pane opens only by taking space, never while another pane grows, and never under its `min`.
- A pane that a collapse or a handle shut gets its size back from an expand, from the pane that got it, when both were within their limits.
- A drag starts only with none going on, and each that ends is told.
- Only the pointer that holds the handle resizes, and a stray pointer changes nothing.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The panes model holds three lists of three panes in whole sizes, whose sum is 6, one of them too small for all of its mins, and moves of 1, 2 and 6.
- The panes model keeps the size and the neighbour an expand restores only while a pane is shut. The kernel reads them only then, and writes both again at each shut.
- A handle that is turned off, a handle that leaves the page and a disposed owner are one step of the drag model. The browser replay takes it by turning the handle off. The model does not go on after the owner is gone: `createSplitter.dispose.idle` and `createSplitter.dispose.in-a-callback` in the function spec hold that a disposed splitter ends its drag once and starts none.

## What this does not check

- `equal`, a function as `redistribute`, a reset and sizes in pixels, which the property and the fixed cases of `internal-splitter-decisions.test.ts` and `internal-splitter-sizes.test.ts` hold.
- The pointer capture and the selection of text, which `internal-splitter.browser.test.tsx` holds with a real mouse, and the click of a button inside a handle, which `createSplitter.drag.child-click` holds.
- Another number of panes, an option that is still loading and a size set in another unit, which the function spec holds.
