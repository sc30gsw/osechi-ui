# ScrollArea

A `ScrollArea` scrolls its content natively under scrollbars that match the theme. `ScrollArea.Autosize` grows with its content up to a maximum height, then scrolls.

## Sub-features

- `scroll-area-scroll`: the wheel, the thumb, the track and the keyboard scroll the list, and the page says which edge it reached.
- `scroll-area-settings`: the switches change when the scrollbars show, their size, their side and their axes, the fade of the edges, the room for the scrollbars and whether the page scrolls on at an end of the list.
- `scroll-area-position`: `Go to the first release` scrolls the list from outside it, and `Close the list` then `Open it where it was` take it off the page and back at the same place.
- `scroll-area-autosize`: `Add messages` and `Clear messages` change the content of the second area, and the page says whether it overflows.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ScrollArea` section below `Skeleton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Scrolling.** `apps/playground/tests/scroll-area.e2e.ts` drives "the wheel, the thumb, the track and the keyboard scroll it, and it tells which edge it reached".
- **Each switch, before and after.** The same file drives "each setting changes the scrollbars, the room for them and the edges".
- **Fade, ends and place.** The same file drives "the depth of the fade and what happens at an end of the list have settings" and "a list opens again where it was".
- **Growing.** The same file drives "the autosize area grows with its messages up to its maximum, then scrolls and says so".

## Gotchas

- The scrollbars are hidden from assistive technology, so a locator by role finds only the viewport. Find a scrollbar by its class and `data-orientation`.
- A hidden scrollbar keeps its box and is at an opacity of 0, so `toBeVisible` passes for it. Read `data-visible` or its opacity.
- A press on the track takes the middle of the thumb to the pointer and goes on as a drag. A touch does the same.
