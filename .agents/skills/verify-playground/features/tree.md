# Tree

A `Tree` shows nested data. `createTree` makes the store that holds which nodes are open, selected and checked. `FlatTreeNode` is one row of a tree that renders its rows as a list.

## Sub-features

- `tree-project`: files that open, load, move and get selected, with buttons that open all, close all, swap open and closed, and scroll to one. Six switches change its lines, selection, checkboxes, drag handle, closed nodes and indent.
- `tree-filter`: a search field that keeps the files that match and the folders above them.
- `tree-long`: 10,100 rows of `FlatTreeNode` that render only the ones in view.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Tree` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, close, load and scroll.** `apps/playground/tests/tree.e2e.ts` drives "a press and the keys open folders, a folder loads what is in it, and every file can be shown at once".
- **Move a file.** The same file drives "a file moves with the pointer and with the keys".
- **Each switch, before and after.** The same file drives "each setting changes the lines, the selection, the checkboxes, the handle, the closed nodes and the room".
- **A search.** The same file drives "a search keeps the files that match and the folders above them".
- **A long list.** The same file drives "a list of 10,100 rows renders the ones in view, and End reaches the last".

## Gotchas

- The `treeitem` holds its children too, so press its row, the element in it with the same `data-value`.
- `Collapse all` leaves the children of `node_modules` loaded.
