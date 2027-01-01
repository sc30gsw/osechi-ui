# Typography

A `Typography` gives the look of the library to plain HTML inside it, such as an article from an editor or from Markdown.

## Sub-features

- `typography-content`: headings, texts, links, lists, code, quotes, tables and details in it take the look.
- `typography-unstyled`: with `unstyled` they look as the browser draws them.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Typography` section. The button under the card changes the setting.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The article.** Read it, open its details and press `Unstyled`. `apps/playground/tests/typography.e2e.ts` drives "opens its details, and loses its look when unstyled".

## Gotchas

- The article is written with `innerHTML`, as text from an editor is.
- `verify-component-spec` holds the look of each element in three engines. This drive proves it on the hydrated page.
