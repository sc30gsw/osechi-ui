# SkipLink

A `SkipLink` is a link that stays out of sight until Tab reaches it. A press takes the focus past the menu of the page, to the element that `target` names.

## Sub-features

- `skip-link-orders`: the link goes past the menu to the orders, and the next Tab goes on from there.
- `skip-link-help`: `Make the link skip to the help` gives the link another `target`.

## How to get to it (user POV)

- Open the playground root page `/`, press the text that says to start there, in the `SkipLink` section, and press Tab.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Past the menu.** `apps/playground/tests/skip-link.e2e.ts` drives "a link comes in on Tab, and Enter takes the focus past the menu" and reads which element has the focus, whether the link is in sight, and the address of the page.
- **By mouse.** The same file drives "a mouse press on the link that Tab brought in goes to the orders too".
- **Another target.** The same file drives "the link goes where its target says now".

## Gotchas

- The orders take the focus with a `tabindex` of -1 that the link gives them, and lose it once the focus goes on.
- WebKit's Tab goes to a link here because Playwright turns that on. In Safari a user turns it on in its settings, or presses Option and Tab.
- `verify-component-spec` holds every press and target. This drive proves it on the hydrated page.
