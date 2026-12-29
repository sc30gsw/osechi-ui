# AspectRatio

An `AspectRatio` gives each of its direct children one width-to-height ratio, and crops an image or a video to it.

## Sub-features

- `aspect-ratio-ratio`: the image is a square until `Ratio 16 / 9` sets `ratio`.
- `aspect-ratio-own-style`: `The image's own style` gives the image a width, an `aspect-ratio` and an `object-fit`, which win.
- `aspect-ratio-unstyled`: `Unstyled` leaves the image at its own size.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Aspect ratio` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** Read the image's size and `object-fit` on both sides of each switch. `apps/playground/tests/aspect-ratio.e2e.ts` drives "is a square until ratio changes its height, keeps its own style, and takes its own size when the AspectRatio is unstyled".

## Gotchas

- `verify-component-spec` holds each prop, a child's own class and style props, a padded child and a `<style>` child. This drive proves the ratio on the hydrated page.
