---
name: verify-formal-splitter
description: Model-checks with tla-ts, on models in TypeScript that call the kernel in packages/primitives/src/internal-splitter-decisions.ts, the sizes of three panes of createSplitter as handles move, go to an end and are reset and panes collapse and expand, and one drag as two pointers press, move, release and cancel over a handle, and replays every step of the drag's state graph against the primitive itself in the browser project. Use when a change edits createSplitter, packages/primitives/src/internal-splitter.ts, packages/primitives/src/internal-splitter-decisions.ts, packages/primitives/src/internal-splitter-sizes.ts, formal/splitter, packages/primitives/tests/create-splitter.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal splitter

## The promise

However handles move and panes collapse and expand, the panes of `createSplitter` fill the container, none is under its `min` unless it can collapse, and each collapse is told. A drag belongs to the pointer that pressed the handle: another one neither moves nor ends it, and each resize that starts ends once. Once the owner is gone, a handle still on the page starts none.

`formal/splitter/SplitterPanes.tla.ts` and `formal/splitter/SplitterDrag.tla.ts` are the models of that behaviour. Their steps call the kernel in `packages/primitives/src/internal-splitter-decisions.ts`, through which `createSplitter` decides each resize and each step of a drag. So tla-ts checks the models' rules on the code that ships. `packages/primitives/tests/create-splitter.browser.test.tsx` ties the drag model to the primitive: it takes every step from every state with dispatched pointer events, and compares the callbacks, the active handle, the waiting frame and the size.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-splitter-decisions.ts`: `resizedPanes`, `panesAtEnd`, `reachOfHandle`, `resetPanes`, `fittedPanes`, `collapsedPane`, `expandedPane`, `gripAfter` | The pure kernel that decides the sizes and whose drag it is. |
| `packages/primitives/src/internal-splitter-sizes.ts` | The units and the limits the kernel reads, in percentages. |
| `packages/primitives/src/internal-splitter.ts`: `createSplitterPanes` | The listeners, the frames and the callbacks, which the browser replay drives. |
| `formal/splitter` | The two models, their chart setups and their views. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/spec/createSplitter.ts` | Its entries for a disposed owner, which the drag model does not go past. |
| `packages/primitives/tests/create-splitter.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the drag's graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-splitter
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/splitter/SplitterDrag.tla.ts` and `node scripts/check-model-guards.ts formal/splitter/SplitterPanes.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The sizes keep their sum, none is negative and none goes past its `max`.
- Only a collapsible pane is ever under its `min`, and only while it is shut.
- A collapsible pane that a handle asks for all its space shuts, where the other panes have room for what it frees.
- A shut pane beside a handle stays shut until the handle asks for its threshold.
- `onCollapseChange` is told of each pane that shuts or opens, and what it is told is what the sizes say.
- Home and End go where the handle tells that it reaches.
- In a container that keeps its size, a fit changes nothing.
- A shut pane opens only with space that others give, and never under its `min`.
- An expand gives back what a pane held, from the pane that got it, when both were within their limits.
- `onResizeStart` is called once the pointer has moved the panes, never for a press alone, and each resize that starts is told its end.
- The panes move only in a resize, and a stray pointer changes nothing.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The panes model holds three lists of three panes in whole sizes, whose sum is 6, one of them too small for all of its mins, and moves of 1, 2 and 6.
- The panes model keeps the size and the panes an expand takes from only while a pane is shut. The kernel reads them only then, and writes both again at each shut.
- A handle that is turned off, a handle that leaves the page and a disposed owner are one step of the drag model. The browser replay takes it by turning the handle off. The model does not go on after the owner is gone: `createSplitter.dispose.idle` and `createSplitter.dispose.in-a-callback` in the function spec hold that a disposed splitter ends its drag once and starts none.

## What this does not check

- `equal`, a function as `redistribute`, a reset whose share is no whole size, a container that changes its size and sizes in pixels, which the property and the fixed cases of `internal-splitter-decisions.test.ts` and `internal-splitter-sizes.test.ts` hold.
- The pointer capture and the selection of text, which `internal-splitter.browser.test.tsx` holds with a real mouse, and the click of a button inside a handle, which `createSplitter.drag.child-click` holds.
- Another number of panes, an option that is still loading and a size set in another unit, which the function spec holds.
