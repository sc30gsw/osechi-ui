# Popover

A `Popover` shows its `Popover.Dropdown` next to its `Popover.Target` when the target is pressed, and closes it on the next press, on Escape in the dropdown and on a press outside.

## Sub-features

- `popover-rename`: an uncontrolled Popover whose target is an element, with a field in its dropdown. Each switch, `To the right`, `With arrow`, `With overlay` and `Keep mounted`, changes one prop of it, and `popover-rename-calls` lists the callbacks that ran.
- `popover-confirm`: a controlled Popover in place with a kept dropdown, whose target is a function child.
- `popover-filter`: a Popover with one switch for each other look (offset, side, shadow, arrow, overlay, motion) and for each answer it gives to a press outside, to Escape and to `withRoles`. The page writes the side the dropdown is on and how often it finished opening and closing. The switches are the names in `apps/playground/src/sections/popover-setups.ts`.
- `popover-word`: a target that is a text over two lines. `Beside one line` places the dropdown at the middle of its first line in place of the middle of all lines.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Popover` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, dismiss and each setting.** `apps/playground/tests/popover.e2e.ts` drives "the target opens and closes its dropdown, Escape and a press outside dismiss it, and each setting changes it": it reads the ARIA attributes, where focus goes, where the dropdown is, the callbacks in order, the arrow, the overlay, and the text a kept dropdown holds.
- **A function child.** The same file drives "a function child has the target's ARIA attributes in the server's HTML, and the app holds the state".
- **Every look and every answer.** The same file drives "every look and every answer to a press or a key changes the Popover that has it". It leaves `Changes side while open`, `Stays when out of view`, `Slow pop`, `Red blurred overlay`, `Arrow near the corner` and `Waits for the release outside` to the eye: `verify-component-spec` holds their props.
- **A text over two lines.** The same file drives "a word that wraps has its dropdown beside one of its lines only while the app asks".

## Gotchas

- The dropdown is in a portal unless `withinPortal` is `false`, so find it in `popover-portal` and not in the section. Its overlay is in the shared portal, which `focusOn` must keep.
- An element child gets its ARIA attributes only once the page runs.
- `verify-formal-popover` replays every open, close and dismissal; `verify-component-spec` holds the props, the placement and the look.
