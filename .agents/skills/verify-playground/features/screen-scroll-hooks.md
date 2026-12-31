# Screen and scroll hooks

The `Screen and scroll hooks` section shows one example for each hook of `@osechi/primitives` that measures an element or the window, or follows a scroll. The same examples are the stories under `Hooks/Screen and scroll` in Storybook.

## Sub-features

- `screen-scroll-hooks-element-size`: `createElementSize`, the width and height of a box, with or without its padding and border.
- `screen-scroll-hooks-resize-observer`: `createResizeObserver`, where the content of a box starts and how large it is.
- `screen-scroll-hooks-viewport-size`: `createViewportSize`, the width and height of the window.
- `screen-scroll-hooks-media-query`: `createMediaQuery`, one of three media queries, and whether it matches.
- `screen-scroll-hooks-in-viewport`: `createInViewport`, whether a card in a scrolling menu is in view.
- `screen-scroll-hooks-intersection`: `createIntersection`, how much of a photo is inside its list, with a margin that looks ahead.
- `screen-scroll-hooks-window-scroll`: `createWindowScroll`, how far the page has scrolled, and buttons that scroll it.
- `screen-scroll-hooks-scroll-direction`: `createScrollDirection`, which way the page last scrolled.
- `screen-scroll-hooks-headroom`: `createHeadroom`, a header that hides as the page goes down, over 100 or 400 pixels, and the callbacks it runs.

## How to get to it (user POV)

- Read the section under the heading `Screen and scroll hooks` on the playground root page `/`. Each example is a group named after its hook.
- Open `Hooks/Screen and scroll` in Storybook and pick a hook.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, finds its example by the hook's name, and captions the state before and after.

- **createElementSize.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createElementSize follows the size of a box, with its padding and border when asked".
- **createResizeObserver.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createResizeObserver tells where the content of a box starts and how large it is".
- **createViewportSize.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createViewportSize follows the size of the window".
- **createMediaQuery.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createMediaQuery follows the window for one query and the system for another".
- **createInViewport.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createInViewport tells when a card scrolls into view".
- **createIntersection.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createIntersection tells how much of a photo is inside its list, and looks ahead when asked".
- **createWindowScroll.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createWindowScroll tells how far the page has scrolled and scrolls it".
- **createScrollDirection.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createScrollDirection tells which way the page last scrolled".
- **createHeadroom.** `apps/playground/tests/screen-scroll-hooks.e2e.ts` drives "createHeadroom hides a header as the page goes down, brings it back and calls as it does".

## Gotchas

- The stories have no play function. This drive is what presses the buttons and scrolls, and the story run holds the first render, accessibility and Solid's diagnostics.
- The three hooks that follow the page's scroll need a page longer than the window. Their examples have the checkbox `Make the page longer`, which a story needs before anything scrolls.
- `verify-formal-scroll` holds every order of scrolls and resizes. This drive proves that a user can reach each hook.
