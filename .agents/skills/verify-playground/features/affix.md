# Affix

An `Affix` keeps its children at a fixed distance from the sides of the window that `position` names, over the page at `zIndex`, in a portal unless `withinPortal` is off.

## Sub-features

- `affix-in-window`: a Back to top button in a portal node of its own, `affix-portal`, on the page while `Pin to the window` is on. `Halfway down on the left` changes its `position`, `Only once scrolled` keeps the button away until the page is scrolled, and `Under the notice` gives it a `zIndex` below that of a notice in the same corner. `Clear of the notch` turns `withSafeArea` on.
- `affix-in-card`: an `Affix` rendered in place, in a card that stands in for the window. `Across the card` names two opposite sides, so it fills the bottom edge.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Affix` section below `Portal`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Pinned to the window.** `apps/playground/tests/affix.e2e.ts` drives "a button pinned to the window stays while the page scrolls, and each prop moves it": it hides the rest of the page, captions the state before and after each switch, and reads the button's distance from the window's sides, the page's scroll and which element a press on the button reaches.
- **Once scrolled.** The same file drives "a button that waits for the scroll slides in once the page is scrolled and leaves at its top" and reads whether the button is on the page.
- **Clear of the notch.** The same file drives "a button in the corner keeps clear of a notch and of the home indicator, on the side each is on". In Chromium it tells the browser which parts of the screen are covered. Firefox and WebKit take no such setting, so there the button must not move.
- **In place.** The same file drives "an Affix rendered in place keeps to the corner of its card, and two opposite sides stretch it" and reads the distance from the card's sides.

## Gotchas

- `Back to top` scrolls smoothly, so poll the page's scroll after a press.
- The pinned button is off on a fresh page, so that it covers nothing in the other sections. The one in the card gives the consumer's ref drive its element.
- The page has no `viewport-fit=cover`, so on a real phone `Clear of the notch` moves nothing.
- The card has `contain: paint`, which makes it the box a fixed element is placed in.
- `verify-component-spec` holds the full `position`, `zIndex`, `withinPortal` and `portalProps` contract; this drive proves it live on the hydrated playground page.
