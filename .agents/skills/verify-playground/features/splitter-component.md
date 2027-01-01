# Splitter

A `Splitter` holds two or more `Splitter.Pane` with a line between each two, which the user moves to resize them.

## Sub-features

- `splitter-component-move`: a drag, or an arrow key on a focused line, resizes the panes beside it, and a double click gives them their first sizes.
- `splitter-component-collapse`: `Hide files` and `Show files`, or Enter on the line, collapse and expand the first pane.
- `splitter-component-kept-by-the-app`: the second splitter shows the sizes the app holds, and the buttons under it change them.
- `splitter-component-settings`: each switch changes one setting of the first splitter, and `Files in pixels` gives its first pane a fixed width.
- `splitter-component-thumb`: each line has a small bar, `Dots` turns it into a raised thumb with six dots, and `Own icon` puts the app's text in the raised thumb.
- `splitter-component-server`: the server draws every pane at its size, and hydration keeps the elements.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Splitter component` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag, press keys, collapse, then each setting off and on.** `apps/playground/tests/splitter-component.e2e.ts` drives "its lines resize the panes by a drag, by the keys and from code, and each setting changes it": it hides the rest of the page, captions the state before and after each step, and reads the sizes, colours and attributes that change.
- **Load the page with its script held back.** The same file drives "the server draws the panes at their sizes, and hydration keeps them".

## Gotchas

- The section named `Splitter` drives the primitive `createSplitter`. This one drives the component.
- A double click shares out only the room of the two panes beside the line. After a resize that took from a third pane, the drive presses `First sizes`.
