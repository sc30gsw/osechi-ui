---
name: verify-formal-tree
description: Model-checks with TLC, on four hand-written TLA+ models, which nodes of one Tree are open, selected and focused as nodes are pressed, keys are pressed and the app calls its store, with one node or several selected, when the children of a node load, fail and load again, where a dragged node is marked and dropped, by its row or by a handle, and where the keyboard moves a node to when allowDrop refuses places, replays every step of each model's state graph against the kernels in packages/core/src/tree-key-states.ts, tree-load-states.ts, tree-drag-states.ts and tree-move-states.ts, and against the built Tree and FlatTreeNode in the browser project. Use when a change edits Tree, FlatTreeNode, createTree, packages/core/src/Tree.tsx, packages/core/src/FlatTreeNode.tsx, a module of packages/core/src whose name starts with tree- or create-tree, formal/tree, tests/formal-tree-differential.test.ts, tests/support/formal-tree-successors.ts, packages/core/tests/tree-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal tree

## The promise

The focus always rests on a node that shows. An arrow key alone moves the focus, or opens and closes a node, and selects nothing. A press with Shift selects from the node selected last. A node asks for its children once at a time, and again after a failure or an `invalidateNode`. A node never goes into itself, whether the pointer or the keyboard moves it, and it is dropped only where the mark was.

The models in `formal/tree` are the hand-written TLA+ specification of that behaviour. TLC checks every rule of their `.cfg` files. `tests/formal-tree-differential.test.ts` replays each graph against the kernel that the model restates. `packages/core/tests/tree-model.browser.test.tsx` takes every step from every state on a real page.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/tree-key-states.ts`, `formal/tree/TreeKeys.*` | Where a key moves the focus, and what a press, a key and the app select. |
| `packages/core/src/tree-load-states.ts`, `formal/tree/TreeLoad.*` | When a node loads its children, and which change the app is told. |
| `packages/core/src/tree-drag-states.ts`, `formal/tree/TreeDrag.*` | Which node the pointer drags, and the place that is marked. |
| `packages/core/src/tree-move-states.ts`, `formal/tree/TreeMove.*` | The places that the keyboard reaches with a node, with and without places that `allowDrop` refuses. |
| `packages/core/src/create-tree.ts`, `packages/core/src/create-tree-drag.ts`, `packages/core/src/create-tree-move.ts`, `packages/core/src/bind-tree-nodes.ts`, `packages/core/src/tree-item.ts`, `packages/core/src/flat-tree-root.ts` | The code that calls the kernels, which the browser replays drive through `Tree` and `FlatTreeNode`. |
| `tests/formal-tree-differential.test.ts`, `tests/support/formal-tree-successors.ts` | The kernel replays, and the number of states of each model. |
| `packages/core/tests/tree-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replays. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-tree
```

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Three levels and four nodes stand for a tree of any size.

## What this does not check

- The place in a row where the pointer changes `before` to `inside` or `after`, checkboxes, `scrollTo`, typed text that finds a node, and the texts told to a screen reader. `packages/core/tests/tree.browser.test.tsx` and the entries of `packages/core/spec/Tree.ts` hold them.
- `FlatTreeNode` with several nodes selected, and rows that are not rendered. `packages/core/tests/tree.browser.test.tsx` holds a key that moves to such a row.
