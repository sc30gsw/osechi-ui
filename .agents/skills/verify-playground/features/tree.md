# Tree

A `Tree` shows nested data. `createTree` makes the store that holds which nodes are open, selected and checked. `FlatTreeNode` is one row of a tree that renders its rows as a list.

## Sub-features

- `tree-project`: files that open, load, move and get selected, with buttons that open all, close all, swap open and closed, and scroll to one. Six switches change its lines, selection, checkboxes, drag handle, closed nodes and indent.
- `tree-filter`: a search field that keeps the files that match and the folders above them.
- `tree-albums`: albums in a box that scrolls. One button uploads a photo into a closed album and goes to it. The other lets Ana delete her albums 2 seconds later, so that a move by the keys is under way.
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
- **An upload into a closed album.** The same file drives "a photo uploaded into a closed album is scrolled to as soon as it comes".
- **Albums go during a move by the keys.** The same file drives "an album that the keys move goes to a place that is left after another person deletes albums" and "Enter cancels the move of an album whose place another person deleted, and the keys work again".
- **A long list.** The same file drives "a list of 10,100 rows renders the ones in view, and End reaches the last".

## Gotchas

- The `treeitem` holds its children too, so press its row, the element in it with the same `data-value`.
- `Collapse all` leaves the children of `node_modules` loaded.
- A press on a button takes focus from the album that the keys move, and that cancels the move. The drive sends `click` to the `Ana deletes her albums` button instead of pressing it, as another person would not take the focus.
