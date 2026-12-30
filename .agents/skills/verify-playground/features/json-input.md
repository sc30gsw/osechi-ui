# JsonInput

A `JsonInput` takes JSON as text, tells when it is not valid, and can lay it out again.

## Sub-features

- `json-checked`: text that is not JSON shows `validationError` once the field is left, and hides it while the field has the focus.
- `json-laid-out`: with `formatOnBlur` the text is laid out again as the field is left, by `indentSpaces`.
- `json-own-format`: `deserialize` and `serialize` read and write another format.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `JsonInput` section below the native selects.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Check.** Type unfinished JSON into `Theme settings`, leave it, then finish it. `apps/playground/tests/json-input.e2e.ts` drives "text that is not JSON is told once the field is left, and not while it is corrected".
- **Layout.** Type JSON on one line into `Request body` and leave it, then do the same with tags in `Tags split by commas`. `apps/playground/tests/json-input.e2e.ts` drives "text is laid out again as the field is left, by JSON or by the app's own format".

## Gotchas

- Nothing is checked or laid out while the field has the focus, so leave it before you read it.
