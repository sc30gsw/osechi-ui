# Autocomplete

An `Autocomplete` is a text field that suggests options from `data` and keeps any text.

## Sub-features

- `autocomplete-live`: an `Autocomplete` whose text the app holds, with a group of options and a disabled one. Each switch changes one prop of it, and `Refuse the town` makes the app keep its text.
- `autocomplete-store`: an `Autocomplete` with a store of `createAutocomplete`, whose button writes the text from outside.
- `autocomplete-form`: an `Autocomplete` with a `name` and a `defaultValue`, whose text the form sends.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Autocomplete` section beside the `Select` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/autocomplete.e2e.ts` drives "a text typed or taken from the list reaches the app and stays only when the app takes it, and each setting changes the field".
- **The keys and the store.** `apps/playground/tests/autocomplete.e2e.ts` drives "the keys take an option, and a store writes the text from outside".
- **In a form.** `apps/playground/tests/autocomplete.e2e.ts` drives "the form sends the text under the name, and the page from the server shows it".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `autocompletePortals` in `autocomplete-setups.ts` names.
