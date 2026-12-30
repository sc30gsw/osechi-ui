# ImageCropper

An `ImageCropper` shows a photo behind a window, and the user moves, zooms, turns and mirrors the photo until the window holds the part to keep. `createImageCropper` holds its state for an app with controls of its own, and draws the crop.

## Sub-features

- `image-cropper-photo`: a cropper with its controls, and the cropped rectangle under it. Each switch changes one prop. `Refuse every change` makes the app hold the zoom, the rotation and the flip.
- `image-cropper-avatar`: a round crop with a controller, buttons of the app inside `ImageCropper.Controls`, and `Save the avatar`, which shows the picture of the crop.
- `image-cropper-scan`: a photo that starts turned, mirrored and zoomed, with limits of its own, and the last change it asked for under it.
- `cropper-failed-early`: a photo that is broken in the server's markup, so it has failed before hydration, and the count of the calls of `onError` under it. Only `/?cropper-failed-early` shows it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ImageCropper` section below `Radio`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Drag, wheel, tap, controls and keys.** `apps/playground/tests/image-cropper.e2e.ts` drives "a photo is dragged, zoomed, turned, tapped and put back, by the mouse and by the keyboard, and the app is told the cropped rectangle".
- **Each setting off, then on.** The same file drives "each button after the croppers changes the first one, checked before and after".
- **An app's own controls and the picture.** The same file drives "an app with controls of its own turns the avatar and saves the picture of the crop".
- **A start and limits of its own.** The same file drives "a scan starts turned, mirrored and zoomed, keeps to its limits, and Reset gives that start back".
- **A failure before hydration.** The same file drives "the app is told of a photo that failed before the page was hydrated".

## Gotchas

- The photo is `hidden` from sight until it is measured, so wait for the `Cropped` text before you drag.
- A press that travels 4 pixels or less is a tap, and moves the pressed place to the middle.
- No drive here pinches. `packages/core/tests/image-cropper.browser.test.tsx` holds two fingers.
