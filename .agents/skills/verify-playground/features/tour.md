# Tour

A `Tour` shows a visitor a page in steps. Each step has a tooltip beside its target, and an overlay that covers the page but the target.

## Sub-features

- `tour`: a tour of three steps over a small board. The first is about a button. The second is about a report that comes 400 milliseconds after its step opens. The third is about the last row of a list that scrolls. `Beacons` turns `mode="beacon"` on, `Use the target` turns `withOverlayInteraction` on, `No overlay` turns `withOverlay` off, `End by a press beside it` turns `closeOnOverlayClick` on, and `Own look` gives a `color`, a `spotlightRadius` and a `maxWidth`. A second tour explains a button inside a `Modal`.
- `tour-parts`: a `Tour.Root` with each part placed by the app, and buttons that move the tour through `createTour`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Tour` section below `Tooltip`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Step by step.** `apps/playground/tests/tour.e2e.ts` drives "a tour shows each step beside its target, waits for a target that comes late and scrolls to one in a list": it reads the distance from the tooltip to its target, the scroll of the list and where the focus is.
- **By the keyboard.** The same file drives "the arrow keys move the tour, Tab stays in it and Escape ends it".
- **The page behind.** The same file drives "the page behind takes a press only through the hole, and a press beside it can end the tour", with a real press of the mouse at the target.
- **Beacons.** The same file drives "beacons wait at their targets, and each opens its step".
- **On as the page loads.** `apps/playground/tests/dev/tour.e2e.ts` opens the development page with `open-tour` in its address, so the server writes the tour in place, and drives "a tour in place that is on as the page loads shows its step once hydrated, goes on and ends, and the page reports nothing".
- **In a Modal.** The same file drives "a tour in a Modal lies over it, and Escape ends the tour before it closes the Modal".
- **Parts.** The same file drives "the parts of a tour take a list of chapters of the app's own".

## Gotchas

- The tour is in the top layer, so no `z-index` of the page goes over it.
- `Next` slides the tooltip for 300 milliseconds, so poll its place.
- The tour of `tour-parts` is always active and hidden until `Show the welcome` is pressed. It gives the consumer's ref drive each part.
- `verify-component-spec` holds the contract of each prop, and `verify-formal-tour` the order of the steps and of the callbacks. This drive proves them live on the hydrated page.
