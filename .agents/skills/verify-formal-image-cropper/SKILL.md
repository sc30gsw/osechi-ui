---
name: verify-formal-image-cropper
description: Model-checks with TLC, on two hand-written TLA+ models, what a mouse and two fingers over an ImageCropper do as they press, tremble, travel, are let go and are cancelled, and where its image is as it is zoomed, pinched, moved, turned, resized, reset and replaced, with a zoom of its own, one the app takes and one the app refuses, and replays every step of each model's state graph against the kernel in packages/core/src/image-cropper-states.ts and against the built ImageCropper in the browser. Use when a change edits ImageCropper, createImageCropper, packages/core/src/ImageCropper.tsx, packages/core/src/ImageCropperViewport.tsx, packages/core/src/ImageCropperImage.tsx, packages/core/src/create-image-cropper.ts, packages/core/src/create-cropper-gesture.ts, packages/core/src/image-cropper-states.ts, packages/core/src/image-cropper-geometry.ts, packages/core/src/asked-value.ts, formal/image-cropper, tests/formal-image-cropper-differential.test.ts, tests/support/formal-image-cropper-successors.ts or packages/core/tests/image-cropper-model.browser.test.tsx.
---

# Verify formal image cropper

## The promise

One pointer drags the image, or the window when the window can be moved and the pointer is on it. A second finger turns the drag into a pinch, and a mouse never joins one. A pointer on a corner resizes the window alone. A pointer that is let go before it travelled is a tap, which sends its place to the middle. A pointer that the gesture does not hold changes nothing.

The image fills the window at every zoom. The place between two fingers that go apart stays between them. A zoom the app refuses changes nothing. Another image starts from the first zoom, unmoved and unturned, and the same image that comes back keeps what was chosen.

When this breaks, a photo shows an empty strip in the crop, a second finger throws the image across the window, or a new photo opens turned on its side.

`formal/image-cropper/CropperGesture.tla` is the hand-written TLA+ specification of the pointers, and `formal/image-cropper/CropperPlace.tla` the one of the place of the image. TLC checks every rule of each `.cfg`. `tests/formal-image-cropper-differential.test.ts` ties the models to the kernel: from each of the 66 and the 631 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/image-cropper-model.browser.test.tsx` takes every step from every state on the built `ImageCropper`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/image-cropper-states.ts` | The pure kernel: whose gesture it is and what it moves, and the offset that a zoom, a resize or a load keeps. |
| `packages/core/src/create-cropper-gesture.ts` | It calls the gesture's kernel for each pointer event, and drops the gesture when a rule changes. Only the browser replay covers it. |
| `packages/core/src/create-image-cropper.ts` | It calls the place's kernel, holds the zoom while the app gives none, and starts again for another image. Only the browser replay covers it. |
| `packages/core/src/ImageCropper.tsx`, `packages/core/src/ImageCropperViewport.tsx`, `packages/core/src/ImageCropperImage.tsx` | The size of the viewport, the image that loads, and what the page shows. |
| `formal/image-cropper` | Each model with its `.cfg`, its chart setup and its view. |
| `tests/formal-image-cropper-differential.test.ts`, `tests/support/formal-image-cropper-successors.ts` | The replay: the state graphs TLC dumps against the kernel's steps, and the numbers of states pinned. |
| `packages/core/tests/image-cropper-model.browser.test.tsx` | The browser replay: every step of each graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-image-cropper
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the state, the step, and what the page showed.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- The gesture model holds one mouse and two fingers. `drop` stands for each change that ends a gesture: the cropper is disabled, its window becomes fixed or resizable, or it gets another image. The browser replay disables it.
- The place model holds one axis, three zooms and two images, and the room that an image as large as the window has: half its width for each step of zoom. Its pinch holds the right edge of the image. The browser replay uses square images in a square viewport.
- The two models are apart: a gesture asks for places, and any order of places is in the second.

## What this does not check

- A pinch at another place than the right edge of the image, and where a window can be moved and resized. `packages/core/tests/image-cropper.browser.test.tsx` holds them.
- The rectangle of a rotated image, and the picture of the crop. The same file holds them.
- The keys, the wheel and the controls, which ask for the same zooms and places. The same file holds them.
