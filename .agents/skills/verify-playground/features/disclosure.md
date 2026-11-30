# Disclosure

A user opens and closes a disclosure by its summary, with a click or with Enter and Space, and a closed disclosure inside an open one stays closed. With scripts off it still opens.

## Sub-features

- `disclosure-click` opens on a click of the summary and closes on the next click.
- `disclosure-keys` opens on Enter and closes on Space while the summary has focus.
- `disclosure-nested` keeps a closed disclosure inside an open one looking closed.
- `disclosure-scripts-off` opens on a click of its summary with scripts off.

## How to get to it (user POV)

- Click the summary `Toggle`.
- Focus the summary and press Enter or Space.
- Open `Toggle` and read the disclosure `Inner` inside it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Click.** Click the summary twice. `apps/playground/tests/disclosure.test.ts` drives "starts closed, opens on a click of its summary and closes on the next click".
- **Keys.** Focus the summary and press Enter, then Space. `apps/playground/tests/disclosure.test.ts` drives "opens on Enter and closes on Space while its summary has focus".
- **Nested.** Open the outer disclosure. `apps/playground/tests/disclosure.test.ts` drives "keeps a closed disclosure inside an open one looking closed".
- **Scripts off.** Open the page with JavaScript disabled and click the summary. `apps/playground/tests/disclosure.test.ts` drives "a disclosure opens with scripts turned off".

## Gotchas

- The disclosure is a native `<details>`, so the test reads its `open` property, not a class.
- `styles` and `classes` on its parts belong to `consumer-styling.md`.
