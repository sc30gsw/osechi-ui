# Popover

A `Popover` shows its `Popover.Dropdown` next to its `Popover.Target` when the target is pressed, and closes it on the next press, on Escape in the dropdown and on a press outside.

## Sub-features

- `popover-rename`: an uncontrolled Popover whose target is an element, with a field in its dropdown. Each switch, `To the right`, `With arrow`, `With overlay` and `Keep mounted`, changes one prop of it, and `popover-rename-calls` lists the callbacks that ran.
- `popover-confirm`: a controlled Popover in place with a kept dropdown, whose target is a function child.
- `popover-filter`: a Popover with one switch for each other look (offset, side, shadow, corners, width, arrow, overlay, motion) and for each answer it gives to a press, to a key and to focus. The page writes the side the dropdown is on and how often it finished opening and closing. The switches are the names in `apps/playground/src/sections/popover-setups.ts`.
- `popover-word`: a target that is a text over two lines. `Beside one line` places the dropdown at the middle of its first line in place of the middle of all lines.
- `popover-tip`: a Popover that starts open. `Show the new feature` puts it on the page with its `Share` target.
- `popover-toolbar`: three Popovers in one `Popover.Group`. A press outside closes none of them, so only the group closes the open one as another opens.
- `popover-cities`: a dropdown whose list of 30 cities is in a `Popover.ScrollArea`.
- `popover-file`: a `Popover.ContextMenu` whose dropdown opens at the pointer on a right click, or under a finger that rests, and moves at a second right click. `Browser's menu` turns it off, and `Shorter hold` opens it after 200 ms under a finger. The page writes the action that was chosen.
- `popover-album`: a Popover in the `Album` modal, whose dropdown holds a name to edit in place. Escape in its field ends the edit and closes the Popover, and the next Escape closes the modal.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Popover` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, dismiss and each setting.** `apps/playground/tests/popover.e2e.ts` drives "the target opens and closes its dropdown, Escape and a press outside dismiss it, and each setting changes it": it reads the ARIA attributes, where focus goes, where the dropdown is, the callbacks in order, the arrow, the overlay, and the text a kept dropdown holds.
- **A function child.** The same file drives "a function child has the target's ARIA attributes in the server's HTML, and the app holds the state".
- **Looks and answers.** The same file drives "looks, and answers to a press or a key, change the Popover that has them". It leaves `Changes side while open`, `Stays when out of view`, `Slow pop`, `Red blurred overlay`, `Small corners`, `As wide as its target`, `Holds focus`, `Gives focus back` and `Waits for the release outside` to the eye: `verify-component-spec` holds their props.
- **A text over two lines.** The same file drives "a word that wraps has its dropdown beside one of its lines only while the app asks".
- **A Popover that starts open.** The same file drives "a Popover that starts open closes by a press on its target, which has the class it is given".
- **A right click.** The same file drives "a right click opens the Popover of a file at the pointer, a second one moves it, and the browser's menu comes back while the app asks". It leaves `Shorter hold` to `packages/core/tests/popover-context-menu.browser.test.tsx`.
- **A finger beside another one.** The same file drives "a finger that rests on a file opens its Popover under itself while another finger is held elsewhere". It sends its touches by script and draws a blue dot where each finger is.
- **Escape inside a Modal.** The same file drives "Escape in a field of a Popover inside a Modal closes the Popover alone, also when the field goes away with it".
- **A toolbar whose Popovers share a group.** `apps/playground/tests/popover-parts.e2e.ts` drives "in a Popover.Group the Popover that opens closes the one that was open".
- **A long list.** The same file drives "a long list scrolls inside its dropdown, with the scrollbar at the edge and the padding kept": it presses End in the list, and reads how far it scrolled and where the scrollbar and the first city are.

## Gotchas

- The dropdown is in a portal unless `withinPortal` is `false`, so find it in `popover-portal` and not in the section. Its overlay is in the shared portal, which `focusOn` must keep.
- An element child gets its ARIA attributes only once the page runs.
- `verify-formal-popover` replays every open, close and dismissal; `verify-component-spec` holds the props, the placement and the look.
