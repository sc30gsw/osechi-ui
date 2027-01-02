# Mentions

A `Mentions` is a text field that suggests names once the user types a sign such as `@`, and shows each name it holds as one coloured piece of the text.

## Sub-features

- `mentions-live`: a comment whose value the app holds, with people after `@` and tags after `#`. The switches above it change its props, but `Show the sign before a name` changes the `Mentions.Mention` of its people, and `Let the office fail` belongs to `mentions-office`. `Refuse the comment` makes the app keep its text.
- `mentions-office`: a field of one line with a `name`, whose people come from a function that answers later. `Let the office fail` makes the function fail.
- `mentions-kitchen`: a note whose dishes come after `/` and are stored by a serializer of the app. `Store an order as a short code` changes how the next dish is stored, and `Only read the note` makes the note read-only. Below it stand the last dish chosen and the dishes that the selection touches.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Mentions` section below the selects.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **A name in a text.** `apps/playground/tests/mentions.e2e.ts` drives "a name is suggested, chosen, taken away whole and brought back, and the app can refuse".
- **The settings.** `apps/playground/tests/mentions.e2e.ts` drives "the settings change where the names are suggested and how the field looks".
- **A function that answers later.** `apps/playground/tests/mentions.e2e.ts` drives "the office answers later or fails, and the form sends the names".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `mentionsPortals` in `mentions-setups.ts` names.
- The text of the field is transparent, and a layer over it shows the same text with its colours. Read the text from the field and the names from `.osechi-Mentions-highlight`.
- A name is one piece: Backspace after it takes it away whole.
