# EmptyState

An `EmptyState` fills the place of a list that has nothing in it, with an icon, a title, a description and what to do next.

## Sub-features

- `empty-state-align`: the icon stands over the text, or beside it.
- `empty-state-background`: a round background, grey or in a colour, stands behind the icon.
- `empty-state-size`: the icon, the text and the gaps grow together.
- `empty-state-icon`: `icon` is drawn in place of the two indicators among the children of the second card.
- `empty-state-action`: pressing the action puts the first order in its place.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `EmptyState` section. The buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Settings and the action.** Press each button and read the card. `apps/playground/tests/empty-state.e2e.ts` drives "follows each setting, and gives way to the first order".

## Gotchas

- The setting buttons add up: a setting stays on until its button is pressed again. The coloured background takes the place of the grey one.
- `verify-component-spec` holds the places and the sizes in three engines. This drive proves the settings on the hydrated page.
