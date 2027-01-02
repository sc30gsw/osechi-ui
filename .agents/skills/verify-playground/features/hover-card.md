# HoverCard

A `HoverCard` shows its `HoverCard.Dropdown` next to its `HoverCard.Target` while the pointer is on either of them or the keyboard focus is in one of them. Escape and a press outside close it.

## Sub-features

- `hover-card-person`: a card with a button and a link, in a portal of its own. `Opens on a tap` is on at first and lets a finger open it. `With arrow`, `Far from its target`, `Disabled`, `Stays at Escape` and `Without roles` each change one prop, and `Gives focus back` turns `returnFocus` on and opening on focus off. `hover-card-person-calls` lists the callbacks that ran.
- `hover-card-dishes`: three cards with `role="tooltip"` in one `HoverCard.Group`, which waits 300 ms for the first and not for the next.
- `hover-card-open`: a card in place with `role="tooltip"` that starts open, whose target is a function child.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `HoverCard` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The pointer and each way to close.** `apps/playground/tests/hover-card.e2e.ts` drives "the pointer opens the card and may go to its button, and it closes as the pointer leaves, on Escape and on a press outside": it presses the button in the card and reads the callbacks in order, the arrow and the distance.
- **The keyboard.** The same file drives "the keyboard opens the card, goes through its button and link, and goes on after the target".
- **A group.** The same file drives "of the cards of a group one is open at a time, and each describes its target".
- **A card that starts open.** The same file drives "the server writes a card that starts open in place, and Escape closes it".

## Gotchas

- The card of `hover-card-person` is in `hover-card-portal` and not in the section. The others are in place.
- A finger is left to `packages/core/tests/hover-card.browser.test.tsx`, which sends its touches by script.
- In WebKit, Alt+Tab goes to links and Tab alone does not.
- The openings and closings are the steps of `verify-formal-tooltip`: a HoverCard asks the same kernel.
