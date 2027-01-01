# Menubar

A `Menubar` shows the menus of an app in a row. A press opens one, and from then on the pointer and the arrow keys go from menu to menu. `createMenubar` opens, closes and focuses its menus from outside.

## Sub-features

- `menubar-document`: four menus, of which `Share` is disabled. Each switch, `Share is off`, `Ends stop`, `Above`, `Escape keeps it open` and `Focus moves in`, changes one prop. The page writes the item picked and each call of `onOpenChange`.
- `menubar-hover`: a Menubar whose menus the pointer opens without a press. `disabled` on its last `Menubar.Menu` keeps that one closed. `keepMounted` leaves its other two lists on the page while they are closed, so a check there reads whether a list is visible, not how many there are.
- `menubar-driven`: a Menubar that two buttons drive through `createMenubar`. The page writes the open menu and the one that Tab reaches.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Menubar` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press and pointer.** `apps/playground/tests/menubar.e2e.ts` drives "a press opens a menu, the pointer goes on to the next, and a press on an item picks it": it reads the open list, the item picked and the calls in order.
- **Keys.** The same file drives "the keys go from menu to menu, into a menu and back to its target".
- **Side and trigger.** The same file drives "the position places every menu, and with the hover trigger the pointer alone opens one". It also turns on `closeOnEscape={false}` and `trapFocus`, and reads that the disabled menu stays closed.
- **From outside.** The same file drives "the server's HTML is a horizontal menubar, and createMenubar drives it from outside".

## Gotchas

- Every list is in place, and not in a portal.
- A list that closes stays on the page for 100 milliseconds unless another one opens.
- `verify-formal-menubar` replays every opening, closing and move.
