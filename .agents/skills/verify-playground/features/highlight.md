# Highlight

A `Highlight` marks the parts of a text that match a search.

## Sub-features

- `highlight-search`: what the user types is marked in each line, and an empty field marks nothing.
- `highlight-matching`: whole words, the same case and the same accents each narrow what is found.
- `highlight-look`: the marks change colour and weight, and stay readable on gradient text.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Highlight` section. Type in the `Find a dish` field. The buttons under the lines change how the text is searched and how the marks look.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Search and settings.** Press each button, fill the field with `cafe`, then `ma`, then nothing, and read the marks. `apps/playground/tests/highlight.e2e.ts` drives "marks what the user types, and each setting changes what it finds or how it looks".

## Gotchas

- `verify-component-spec` holds each prop, and `packages/core/tests/highlight-pieces.test.ts` holds the search for generated texts and terms. This drive proves the change on the hydrated page.
