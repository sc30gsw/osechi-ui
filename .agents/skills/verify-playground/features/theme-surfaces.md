# Theme surfaces

A theme's `surfaces` give the page, the cards, the tabs, the quiet labels and the fields of each colour scheme the app's own backgrounds. One switch puts them on a recipe card in both schemes. A second one sets the colours of the empty tracks and of a success message.

## Sub-features

- `surfaces.light` and `surfaces.dark`, each with `page`, `panel`, `panel2`, `sunken`, `muted` and `input`.
- `bg="surface-page"`, the style prop of a surface.
- `--osechi-color-track` and `--osechi-color-success`.

## How to get to it (user POV)

- Scroll to the `Theme surfaces` section and press `Surfaces of the app` or `Track and success colours of the app`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The surfaces.** `apps/playground/tests/theme-surfaces.e2e.ts` drives "a press gives the page, the card, the tabs, the code and the fields of each scheme the colours of the app". Before the press both schemes have the library's backgrounds, after it the app's, and a second press takes them back.
- **The two tokens.** The same file drives "a press gives the empty track of Progress and the success message colours of their own".

## Gotchas

- `packages/core/tests/theme-surfaces.browser.test.tsx` holds which part reads which surface, one scheme given alone, nested themes and values that CSS cannot hold.
- A `filled` field keeps its grey under `input`.
