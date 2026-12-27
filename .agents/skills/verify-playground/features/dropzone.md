# Dropzone

A `Dropzone` takes files that a user drags over it, pastes into it or picks in the file dialog, and gives them to `onDrop`, `onReject` and `onDropAny`. `Dropzone.FullScreen` covers the page while files are dragged over it.

## Sub-features

- `dropzone-live`: the dropzone, with a text for each of its four states. Each switch, `Images only`, `One file at most`, `Filled colours`, `Loading`, `Uploading` and `Disabled`, changes one prop of it. Two lines under it name the files it added and the files it refused.
- `dropzone-cover`: the full-screen dropzone, which `Cover the page` turns on.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Dropzone` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/dropzone.e2e.ts` drives "files that are dragged, dropped or picked reach the page, and each setting changes the dropzone": it hides the rest of the page, captions the state before and after each switch, and reads the text of the state, the colour, and which files the page was given.
- **The cover.** The same file drives "a full-screen dropzone covers the page while files are dragged over it".

## Gotchas

- The drags are events that the test dispatches with a `DataTransfer` of its own. No engine lets a test drag a file from the desktop.
- `verify-component-spec` holds the full prop, part and variable contract, and `verify-formal-dropzone` the order of drags, drops and reads.
