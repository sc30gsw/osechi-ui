# ComboboxPopover

A `ComboboxPopover` opens a list of options from a button, to choose one or several, with a search field over them when asked.

## Sub-features

- `combobox-popover-multiple`: the labels of an issue, several at a time, whose value the app holds. `Refuse the labels` makes the app keep its value, and the other switches change one prop each.
- `combobox-popover-search`: the search field over the labels, which takes the focus, narrows the list and shows a message when nothing is found.
- `combobox-popover-single`: a plan with a group, numbers as values and a `defaultValue`, whose value the form sends.
- `combobox-popover-held`: meeting rooms whose dropdown and search text the app holds, with its own `filter`, `limit` and height, sent by another form.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ComboboxPopover` section beside the `Autocomplete` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Several labels and the search.** `apps/playground/tests/combobox-popover.e2e.ts` drives "a button opens a list of labels that stays open while several are chosen, and its search narrows it".
- **One plan and the keys.** `apps/playground/tests/combobox-popover.e2e.ts` drives "the keys change the plan, choosing it again leaves none, and a setting keeps one chosen".
- **What the app holds.** `apps/playground/tests/combobox-popover.e2e.ts` drives "the app holds a list open and its search text, limits what it shows, and another form sends the rooms".

## Gotchas

- The list renders in a portal, outside the section, so look for its options in the portal that `comboboxPopoverPortals` in `combobox-popover-setups.ts` names.
