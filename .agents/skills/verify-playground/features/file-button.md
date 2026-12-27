# FileButton

A `FileButton` hands its child function `onClick`, which opens the browser's file dialog, and calls `onChange` with what the user picks there.

## Sub-features

- The button: `Upload a photo of your box`, with the names of the photos picked under it, or `No photo yet`.
- `Remove the photo`: calls the function `resetRef` gave, and forgets the names.
- `Send`: reads the photos from the form that `form` names, under `name`, and says `Sent` before their names.
- `More than one photo`: gives `multiple`.
- `Straight from the camera`: gives `capture`, so a phone opens its camera. A computer opens the same dialog.
- `Uploads closed`: gives `disabled` to the `FileButton` and to its button.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `FileButton` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Pick, remove, pick again.** `apps/playground/tests/file-button.e2e.ts` drives "a click opens the browser's file dialog, the names of the photos picked show, the form sends them, and Remove the photo lets the same photo count again": it hides the rest of the page, answers each dialog with files it makes, and captions the state before and after each step, with `More than one photo` and `Uploads closed` off and on. It leaves `Straight from the camera` alone, because a computer opens the same dialog.

## Gotchas

- The browser's own dialog is not part of the page, so a video does not show it.
