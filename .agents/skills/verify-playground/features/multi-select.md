# MultiSelect

A `MultiSelect` is a field that opens a list and shows each chosen option as a pill.

## Sub-features

- `multi-select-live`: a `MultiSelect` whose values the app holds, with a group of options and a disabled one that is chosen. Each switch above it changes one prop of it, and `Refuse the toppings` makes the app keep its values.
- `multi-select-search`: a `searchable` `MultiSelect` with a store of `createMultiSelect` and pills that move, whose button changes the values from outside.
- `multi-select-form`: a `MultiSelect` with a `name`, whose values the form sends in one text.
- `multi-select-long`: a `MultiSelect` with forty options and the settings of its height and its scroll.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `MultiSelect` section below the selects.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choosing and removing.** `apps/playground/tests/multi-select.e2e.ts` drives "each press on an option adds a pill or takes it away, and the app can refuse".
- **The settings.** `apps/playground/tests/multi-select.e2e.ts` drives "the settings limit, hide, clear and redraw the pills".
- **Search, order and the store.** `apps/playground/tests/multi-select.e2e.ts` drives "typing finds an option, the keys move a pill, and a store changes the values from outside".
- **In a form.** `apps/playground/tests/multi-select.e2e.ts` drives "the form sends every value under one name, and a long list scrolls".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `multiSelectPortals` in `multi-select-setups.ts` names.
- Without `searchable` and without a `placeholder` the field is there and cannot be seen. Press the box, not the field.
