# Select

A `Select` is a field that opens a list the library draws, with options from `data`.

## Sub-features

- `select-live`: a `Select` whose value the app holds, with a group of options and a disabled one. Each switch changes one prop of it, and `Refuse the city` makes the app keep its value.
- `select-search`: a `searchable` `Select` with a store of `createSelect`, whose button changes the value from outside.
- `select-form`: a `Select` with a `name` and a `defaultValue`, whose value the form sends.
- `select-details`: three more `Select`s in the `Select details` section. A `searchable` one with the settings of its search, one with the settings of its look, and one with forty options and the settings of its height and its scroll.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Select` section below the native selects.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/select.e2e.ts` drives "a press on an option reaches the app and stays only when the app takes it, and each setting changes the field".
- **Search and the store.** `apps/playground/tests/select.e2e.ts` drives "typing finds an option, the keys choose it, and a store changes the value from outside".
- **In a form.** `apps/playground/tests/select.e2e.ts` drives "the form sends the chosen value under the name, and the page from the server shows it".
- **The search settings.** `apps/playground/tests/select-details.e2e.ts` drives "the settings of a searchable field change when it opens, what it finds and what it marks".
- **The look settings.** `apps/playground/tests/select-details.e2e.ts` drives "the settings of the look change the tick, the arrow, the clear button and the options".
- **A field that loads.** `apps/playground/tests/select-details.e2e.ts` drives "a select that loads keeps its clear button beside the loader".
- **A long list.** `apps/playground/tests/select-details.e2e.ts` drives "the settings of a long list change its height and how it scrolls, and the app can hold it open".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `selectPortals` in `select-setups.ts` or `selectDetailsPortals` in `select-details-setups.ts` names.
