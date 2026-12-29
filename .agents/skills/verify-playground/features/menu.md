# Menu

A `Menu` shows a list of actions next to its `Menu.Target` when the target is pressed or the pointer is on it. An item runs its action and closes the menu, and so do Escape and a press outside.

## Sub-features

- `menu-file`: a Menu that a press opens, with a label, a disabled item, a link, sections, a description and a red item. Each switch, `Stays open on a press`, `Filled`, `With arrow`, `Ends stop` and `First item first`, changes one prop of it. The page writes the item picked and the callbacks that ran.
- `menu-hover`: a Menu that only the pointer opens.
- `menu-click-hover`: a Menu that the pointer opens and a press keeps open.
- `menu-account`: a Menu whose app holds `opened`, with a function child as its target, a kept dropdown and an item that leaves it open.
- `menu-view`: a Menu of checkbox and radio items, alone and in groups, whose app holds what is checked. The page writes it.
- `menu-sort`: a Menu whose items and groups hold what is checked themselves, with marks of its own, a disabled item, coloured items and one that closes the menu.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Menu` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press, keys, letters and items.** `apps/playground/tests/menu.e2e.ts` drives "a press opens it, the keys and letters move through its items, and an item picks and closes": it reads where focus goes, the item picked and the callbacks in order.
- **The pointer.** The same file drives "the pointer opens it, may cross to its items, and a press keeps it open".
- **The app's own state.** The same file drives "the server's HTML names the target's menu, and the app holds whether it is open".
- **Checkbox and radio items.** The same file drives "checkbox and radio items change on a press and leave the menu open" and "a menu keeps what its items check, and an item with closeMenuOnClick closes it".

## Gotchas

- The dropdown of `menu-file` is in `menu-portal` and not in the section. The others are in place.
- A pointer that comes to `Edit the file` opens nothing, because its trigger is a press.
- `With arrow` and `First item first` are left to the eye: `verify-component-spec` holds their props.
- An item or a group that holds its own state starts again at each opening, because the dropdown leaves the page. `menu-sort` keeps it with `keepMounted`.
- `verify-formal-menu` replays every opening and closing.
