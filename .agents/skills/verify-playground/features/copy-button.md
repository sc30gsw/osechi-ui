# CopyButton

A `CopyButton` gives the button its child function returns an action that copies `value`, and tells it for `timeout` milliseconds that the text was copied.

## Sub-features

- The button: `Copy link`, and `Copied` in green after a copy.
- `Stay for 4 seconds`: gives `timeout={4000}`. Off, the default of 1 second counts.
- `Link to the drinks`: changes `value`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `CopyButton` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Copy, wait, paste.** `apps/playground/tests/copy-button.e2e.ts` drives "a click copies the link, the button says Copied for its timeout and keeps focus, and a paste gives the link back": it hides the rest of the page, adds a field to paste into, and captions the state before and after each step, with each switch off and on.

## Gotchas

- With the default `timeout`, `Copied` is gone after 1 second. Read it before a caption of the usual length.
