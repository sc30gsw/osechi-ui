# Popover

A `Popover` shows its `Popover.Dropdown` next to its `Popover.Target` when the target is pressed, and closes it on the next press, on Escape in the dropdown and on a press outside.

## Sub-features

- `popover-rename`: an uncontrolled Popover whose target is an element, with a field in its dropdown. Each switch, `To the right`, `With arrow`, `With overlay` and `Keep mounted`, changes one prop of it, and `popover-rename-calls` lists the callbacks that ran.
- `popover-confirm`: a controlled Popover in place with a kept dropdown, whose target is a function child.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Popover` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, dismiss and each setting.** `apps/playground/tests/popover.e2e.ts` drives "the target opens and closes its dropdown, Escape and a press outside dismiss it, and each setting changes it": it reads the ARIA attributes, where focus goes, where the dropdown is, the callbacks in order, the arrow, the overlay, and the text a kept dropdown holds.
- **A function child.** The same file drives "a function child has the target's ARIA attributes in the server's HTML, and the app holds the state".

## Gotchas

- The dropdown is in a portal unless `withinPortal` is `false`, so find it in `popover-portal` and not in the section. Its overlay is in the shared portal, which `focusOn` must keep.
- An element child gets its ARIA attributes only once the page runs.
- `verify-formal-popover` replays every open, close and dismissal; `verify-component-spec` holds the props, the placement and the look.
