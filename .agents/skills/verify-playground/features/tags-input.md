# TagsInput

A `TagsInput` is a field whose text becomes a tag, with or without a list of suggestions.

## Sub-features

- `tags-input-live`: a `TagsInput` whose tags the app holds, with no list. Each switch above it changes one prop of it, and `Refuse the labels` makes the app keep its tags.
- `tags-input-suggest`: a `TagsInput` with a list, a group, a disabled option, a text that the app holds and tags that move.
- `tags-input-mail`: a `TagsInput` with a store of `createTagsInput` that checks each tag, whose button adds tags from outside.
- `tags-input-form`: a `TagsInput` with a `name`, whose tags the form sends in one text, and a list of forty options that scrolls.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TagsInput` section below the multi-selects.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Typing and removing.** `apps/playground/tests/tags-input.e2e.ts` drives "a text becomes a tag by Enter, a comma or the way out, and the app can refuse".
- **The settings.** `apps/playground/tests/tags-input.e2e.ts` drives "the settings limit, repeat, split, clear and redraw the tags".
- **The list and the store.** `apps/playground/tests/tags-input.e2e.ts` drives "a list offers what is no tag yet, and a store checks each tag".
- **In a form.** `apps/playground/tests/tags-input.e2e.ts` drives "the form sends every tag under one name, and a long list scrolls".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `tagsInputPortals` in `tags-input-setups.ts` names.
- An option that is a tag already is not in the list.
- Typing does not open a list that is shut. Press the field, or an arrow key, first.
