# Drawer built from parts

A user opens the `Route` Drawer, which the app builds from `Drawer.Root`, `Drawer.Overlay`, `Drawer.Content`, `Drawer.Header`, `Drawer.Title`, `Drawer.CloseButton`, `Drawer.Body` and `Drawer.Footer`. It comes from the bottom and rests at half the page. Pulled up it covers nearly the whole page, and pulled down it goes back to the half, then closes. The app's own record names the height it rests at.

## Sub-features

- `drawer-parts-half` opens at half the height of the page.
- `drawer-parts-grow` rests at 92% of the page after a pull up, and tells the app `0.92`.
- `drawer-parts-shrink` rests at the half again after a pull down.
- `drawer-parts-close` closes when it is pulled down from the half, and tells the app.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Drawer built from parts` section.
- Press `Show the route`, then pull the Drawer up and down by its heading or its bar.
- Read the paragraph that starts `The app records the route as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/drawer-parts.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Pull it from height to height.** `drawer-parts.e2e.ts` drives "opens at half the page, is pulled up to the whole of it and back, and closes past the half".
- **Refs.** `apps/playground/tests/consumer.e2e.ts` drives "a consumer's ref receives the root element of every component", which reads the ref of each part of the section.

## Gotchas

- The Drawer is controlled: the app gives `activeSnapPoint` and sets it in `onSnapPointChange`.
- `verify-formal-drawer` holds every step of a pull against its model, on a page of its own.
