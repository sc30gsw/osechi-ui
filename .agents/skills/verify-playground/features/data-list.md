# DataList

A `DataList` shows labels with their values, such as the details of an order.

## Sub-features

- `data-list-orientation`: a label stands beside its value, or above it.
- `data-list-lines`: a line stands between two items, with the space of the list on both sides.
- `data-list-size`: the text, the space and the width of the labels change with the settings.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `DataList` section. The buttons under the card change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Settings.** Press each button and read the list. `apps/playground/tests/data-list.e2e.ts` drives "follows each setting of the list".

## Gotchas

- The setting buttons add up: a setting stays on until its button is pressed again.
- `verify-component-spec` holds the places and the sizes in three engines. This drive proves the settings on the hydrated page.
