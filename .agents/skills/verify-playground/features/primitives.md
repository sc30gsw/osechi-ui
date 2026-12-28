# Primitives

The primitives section shows a value from each primitive of `@osechi/primitives`: the server's value in the markup, the same value while the page hydrates, and the browser's value after. Its regions count presses outside them and call the headroom callbacks.

## Sub-features

- `primitives-server-value` renders the regions and lines the page shows on the server, with probes the client has not claimed yet.
- `primitives-hydrating-value` gives, while the page hydrates, each value the server's markup shows, and the client claims each probe with the server's id.
- `primitives-browser-value` reads the browser's value from each `BrowserValue` after hydration.
- `primitives-commands-once` makes a browser command called while the page hydrates do nothing, but from the first run of an effect created after its primitive.
- `primitives-scrolled-headroom` calls no headroom callback on a page that hydrates scrolled past `fixedAt`, and calls `onPin` and `onFix` on one that hydrates at the top.
- `primitives-stored-count` shows one stored count in two components whose effects each add to it as the page hydrates, and both show the sum, also after a reload.
- `primitives-press-outside` counts a press outside the click-outside region and a click on the listening region, and not a press inside.
- `primitives-region-deleted` clears the hover and focus values of a region that its own button deletes, calls `onBlur` once, and counts no press outside it until it is back.
- `primitives-component-leaves` calls no `onBlur` and no `onClose` for a component that has left the page.

## How to get to it (user POV)

- Read the section under the heading `Primitives`.
- Press inside and outside the region with the text "A region that counts presses outside it".
- Press "Delete this region", then "Bring the region back".
- Press "Remove the note" and "Remove the panel" under the heading `Components that leave the page`.
- Open the page scrolled down, or at the top.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Server value.** Read the server's markup. `apps/playground/tests/primitives-hydration.test.ts` drives "the server renders the regions and lines the page shows, and probes the client has not claimed yet".
- **While hydrating.** Hold the page in hydration. `apps/playground/tests/primitives-hydration.e2e.ts` drives "after each primitive, the client claims the probe the server sent, with the server's id" and "each value its server case reads gives, while the page hydrates, what the server's markup shows".
- **Browser value.** `apps/playground/tests/primitives-hydration.e2e.ts` drives "each BrowserValue then reads the browser's value".
- **Commands.** `apps/playground/tests/primitives-hydration.e2e.ts` drives "while the page hydrates, a browser command called in a component's body or from the first run of an effect created before its primitive does nothing, and called from the first run of an effect created after it acts".
- **Headroom.** `apps/playground/tests/primitives-hydration.e2e.ts` drives "a page that hydrates scrolled past fixedAt calls no headroom callback, and one that hydrates at the top calls onPin and onFix".
- **Stored count.** `apps/playground/tests/primitives-hydration.e2e.ts` drives "two components whose effects add to one stored count while the page hydrates both show the sum, over a reload too".
- **Press outside.** `apps/playground/tests/primitives-hydration.e2e.ts` drives "the primitives attached after hydration: a press inside the click-outside region does nothing and one outside counts, and a click on the listening region counts".
- **Moves and the mouse.** `apps/playground/tests/move.e2e.ts` drags the pad of `createMove`, with `rtl` on, while it refuses presses, which start no drag, and with the pad deleted during a drag, turns the dial of `createRadialMove` by the mouse and by the keyboard, presses it while it refuses presses and removes its component during a drag, and moves the mouse over the areas of `createMouse`, `createMousePosition` and `createTilt`, with a caption before and after each change.
- **Pointer hooks.** `apps/playground/tests/pointer-hooks.e2e.ts` shows `createClickOutside`, with its default press and with `focusin` listed, `createHover`, `createInViewport` and `createIntersection` one at a time, with a caption before and after each change. It also drives "a region deleted with the pointer and focus on it is left by createHover, createFocusWithin and createClickOutside, and is heard again once it is back".
- **Browser requests.** `apps/playground/tests/browser-requests.e2e.ts` shows `createClipboard` with a copy that lands, one the browser refuses, a text and a picture in the browser's own clipboard that a paste gives back, and a browser that copies only text, `createEyeDropper`, `createFileDialog` with several files and with one, `createFullscreenElement` and `createFullscreenDocument`, in the section under the heading `Browser requests`.
- **Event hooks.** `apps/playground/tests/event-hooks.e2e.ts` shows `createActiveElement` as focus enters and leaves a frame, a shadow root and a field that is removed, and `createEventListener` with one ref on two buttons, in the section under the heading `Event hooks`.
- **Masked fields.** `apps/playground/tests/mask.e2e.ts` shows `createMask` with real keys, a key that passes over the slots which do not take it, a saved value put in by code, a real copy, paste and cut, text an input method composes, a card number whose mask changes and a date that `autoClear` clears, a focused field that leaves the page and comes back, and the four mask functions, in the section under the heading `Masked fields`.
- **Components that leave.** `apps/playground/tests/leaving-components.e2e.ts` shows `createFocusWithin` and `createDisclosure` in components that their own buttons remove: `onBlur` and `onClose` run while the component is on the page, and not as it leaves.
- **Scroll hooks.** `apps/playground/tests/scroll-hooks.e2e.ts` shows `createScroller` with its buttons, a drag, a drag that goes on outside the strip, a link that the browser drags instead, a click, few cards and right to left, `createScrollIntoView` at each alignment and stopped by a wheel, and `createScrollSpy` as the page scrolls, as a part is added, and at the end of a scroll area whose last part is short, in the section under the heading `Scroll hooks`.
- **Splitter.** `apps/playground/tests/splitter.e2e.ts` shows `createSplitter` as a mouse drags its handle, as keys move, collapse and open the sidebar, as a double click resets it, with the handle turned off, with a sidebar in pixels as the container narrows, and right to left, in the section under the heading `Splitter`.
- **Storage hooks.** `apps/playground/tests/storage-hooks.e2e.ts` shows `createLocalStorage` with a note that two components, a reload and the same page in a frame share, `createSessionStorage` with a step that a reload keeps, and `createHash` with the browser's Back, in the section under the heading `Storage hooks`.
- **Countdown.** `apps/playground/tests/countdown.e2e.ts` shows `createCountdown` from a duration, started, stopped, reset and started again in `onComplete`, and to a date that is set, changed and invalid, in the section under the heading `Countdown`.
- **Page values.** `apps/playground/tests/page-values.e2e.ts` shows `createBrowserLanguage`, `createPreferredLanguages`, `createNetwork`, `createOrientation` and `createPreferredColorScheme`, each before and after the browser's value changes, and `createOs` in the server's markup and after hydration, in the section under the heading `Page values`.
- **Page effects.** `apps/playground/tests/page-effects.e2e.ts` shows `createDocumentTitle`, `createFavicon` and `createLogger`: the tab's title and icon as messages arrive and are read, and what the console says as a component comes, changes and goes, in the section under the heading `Page effects`.
- **Debounced and throttled hooks.** `apps/playground/tests/paced-hooks.e2e.ts` shows `createDebouncedCallback` with its flush, cancel, `leading` and `maxWait`, `createDebouncedValue`, `createDebouncedState`, `createDebouncedEffect`, `createThrottledCallback`, `createThrottledValue`, `createThrottledState` and `createThrottledEffect` in a small use of each, in the section under the heading `Debounced and throttled hooks`.
- **Timer hooks.** `apps/playground/tests/timer-hooks.e2e.ts` shows `createTimeout` as a delete that Undo cancels, `createInterval` as a stopwatch whose tick length changes while it runs, and `createIdle` as a status that says Away after two seconds with no input, in the section under the heading `Timer hooks`.
- **Press and drag.** `apps/playground/tests/press-drag.e2e.ts` shows `createLongPress` for a held press, a short one and one that moves, `createDrag` on a card that moves, follows one axis and tells a tap, and `createFloatingWindow` on notes that move by their bar, stay inside the viewport as it shrinks too, and move by the arrow keys and from code, in the section under the heading `Press and drag`.
- **Development build.** `apps/playground/tests/dev-diagnostics.test.ts` drives the same page under Solid's development build, which reports no diagnostic of our own code.

## Gotchas

- A `500` from the server means a primitive throws on the server.
- `verify-primitives` holds each primitive on the server, in each engine and against its model, beyond the values the section shows.
