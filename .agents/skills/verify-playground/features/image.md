# Image

An `Image` shows `src`, and `fallbackSrc` in its place when `src` is empty or fails to load. `fit` and `radius` change how it is drawn.

## Sub-features

- `image-live`: one image. The switches `Broken address`, `Evening photo` and `No address` change its `src`, `Fallback` gives it a `fallbackSrc`, and `Contain` and `Rounded` set `fit` and `radius`. The output beside `Failed loads` counts the calls of `onError`.
- `image-failed-early`: an image whose `src` in the server's markup is broken, so it has failed before hydration. Only `/?image-failed-early` shows it, because every other drive fails on an image that does not load.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Image` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/image.e2e.ts` drives "a photo that fails gives way to the fallback, a new photo takes its place, and each prop changes how it is drawn": it hides the rest of the page, captions the state before and after each switch, and reads the image's `src`, `data-fallback`, fit and corners, and the count of failed loads.
- **A failure before hydration.** `apps/playground/tests/image.e2e.ts` drives "an image that failed before the page was hydrated shows its fallback": it reads the broken `src` in the server's markup, then the fallback on the hydrated page.

## Gotchas

- Every image is a `data:` URL, so the drive needs no network.
- The fallback replaces a failed image a moment after the switch, so poll for it.
