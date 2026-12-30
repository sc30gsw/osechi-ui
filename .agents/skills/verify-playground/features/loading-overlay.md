# LoadingOverlay

A `LoadingOverlay` covers its positioned parent with a dimmed layer and a loader while `visible` is true, with `loadingLabel`, `loaderProps`, `overlayProps`, `transitionProps` and `zIndex`. The overlay is a `status` whose hidden text is `loadingLabel`.

## Sub-features

- `loading-overlay-live`: the overlay over a small form. Each switch, `Loading`, `Fade slowly`, `Dots loader`, `Own content`, `Own label` and `Blur the form`, changes one prop of it.
- `loading-overlay-cancellable`: a card that opens covered, with the app's own Cancel button in `loaderProps` and text in `overlayProps`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `LoadingOverlay` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/loading-overlay.e2e.ts` drives "the overlay takes the presses of the form it covers while loading, and each setting changes it": it hides the rest of the page, captions the state before and after each switch, and reads which element a press on the field would reach, the loader's type and content, the text a reader hears, the blur, and that a slow fade keeps the overlay in sight until it ends.
- **Elements of the app's own.** The same file drives "elements given to the loader and the overlay are created once by hydration and once more at a new show, and the ones on the page work": the refs write how many were created on `data-created`, and Cancel hides the overlay.

## Gotchas

- The role is on the overlay, not on the loader, which is found by its class `osechi-LoadingOverlay-loader`.
- The overlay stops presses, not the keyboard: the fields under it still take focus.
- `verify-component-spec` holds the full prop, part and `--lo-z-index` contract; this drive proves it live on the hydrated playground page.
