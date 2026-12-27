# Dropzone

A `Dropzone` takes files that a user drags over it, pastes into it or picks in the file dialog, and gives them to `onDrop`, `onReject` and `onDropAny`. `Dropzone.FullScreen` covers the page while files are dragged over it.

## Sub-features

- `dropzone-live`: the dropzone, with a text for each of its four states. Each switch, `Images only`, `One file at most`, `Filled colours`, `Loading`, `Uploading` and `Disabled`, changes one prop of it. Two lines under it name the files it added and the files it refused.
- `dropzone-cover`: the full-screen dropzone, which `Cover the page` turns on.
- `dropzone-pictures`: a dropzone for pictures under 5 MB that shows each one it added. A button of the page opens its dialog, and a line tells of drags, refusals and the dialog.
- `dropzone-settings`: a dropzone that takes one kind of file, chosen from the lists of MIME types. Each switch changes one prop of it, and `Covers this box only` shows a full-screen dropzone outside a portal.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Dropzone` section. The `Dropzone settings` section comes after it, with one other section between them.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/dropzone.e2e.ts` drives "files that are dragged, dropped or picked reach the page, and each setting changes the dropzone": it hides the rest of the page, captions the state before and after each switch, and reads the text of the state, the colour, and which files the page was given.
- **The cover.** The same file drives "a full-screen dropzone covers the page while files are dragged over it".
- **Pictures.** `apps/playground/tests/dropzone-settings.e2e.ts` drives "pictures that are picked show under the dropzone, and other files are refused with a reason".
- **Settings.** The same file drives "each setting of a dropzone changes what it takes".

## Gotchas

- The drags are events that the test dispatches with a `DataTransfer` of its own. No engine lets a test drag a file from the desktop.
- `verify-component-spec` holds the full prop, part and variable contract, and `verify-formal-dropzone` the order of drags, drops and reads.
- No drive presses `File system dialog`: `verify-component-spec` and a story hold its prop.
- With `Renamed by the app` on, a dropped folder is refused with its name. The reader of the page replaces the one of the library, which is the one that opens folders.
- `Keeps the page on a drop beside it` belongs to one dropzone. The others on the page leave the drop alone, so that the switch shows its effect.
