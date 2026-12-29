# DownloadTrigger

A `DownloadTrigger` hands its child function `download`, which saves `data` as a file, and `loading`, which is true while a `data` function is at work.

## Sub-features

- The button: `Download your order`, with what was saved under it, or `Nothing saved yet`.
- `Made at each click`: gives a function that makes the order in 1.5 seconds, and the button loads for that long.
- `Kitchen closed`: makes that function fail, and the error shows under the button.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `DownloadTrigger` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Save, wait, fail.** `apps/playground/tests/download-trigger.e2e.ts` drives "a click saves the order as a file, the button loads while a function makes the order, and a failure is told": it hides the rest of the page, reads the file the browser saved, and captions the state before and after each click.

## Gotchas

- `Kitchen closed` changes nothing while `Made at each click` is off.
- The browser's list of downloads is not part of the page, so a video does not show it.
