# FloatingWindow

A `FloatingWindow` stays over the page, and its user moves it with the pointer or the arrow keys. A `FloatingWindow.ResizeHandle` in it changes its size. The section holds a packing list that a button pins over the page, and a card in the page that can only be made wider.

## Sub-features

- `floating-window-drag`: the title bar moves the list, and neither its text nor its button does. It stops 12 pixels short of the edge of the screen, and `To the corner` moves it from code.
- `floating-window-keys`: the arrow keys move the list while it has the focus. `Sideways only` holds it to one axis, and `Stay where it is` takes it out of the tab order.
- `floating-window-resize`: the corner of the list resizes it with the pointer, the arrow keys, Home and End.

## How to get to it (user POV)

- Open the playground root page `/`, scroll to the `FloatingWindow` section and press `Pin the packing list`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag.** `apps/playground/tests/floating-window.e2e.ts` drives "it moves by its title bar alone, stops short of the edge of the screen, and goes where the app says".
- **Keys.** The same file drives "the arrow keys move it, one axis alone if asked, and not at all once it is held".
- **Resize.** The same file drives "its corner resizes it with the pointer and the keys, inside its limits, and leaves it where it is".

## Gotchas

- The list is off on a fresh page, so that it covers nothing in the other sections. The card in the page gives the consumer's refs drive their elements.
- The list renders in a portal node of its own, `windows-that-float-portal`.
- `aria-valuenow` of the corner follows a resize at the next frame, so poll it.
- `verify-formal-press-drag` holds the drag of the window, `verify-formal-floating-window-resize` the order of the calls of a resize, and `verify-component-spec` every prop.
