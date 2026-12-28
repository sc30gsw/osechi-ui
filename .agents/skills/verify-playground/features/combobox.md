# Combobox

A `Combobox` joins a target to a dropdown of options. `createCombobox` makes the store that opens it and selects its options, and the app holds the value.

## Sub-features

- `combobox-select`: a button that opens a dropdown with a search field over grouped options, one of them disabled, with a header and a footer. A clear button takes the place of the chevron once a fruit is chosen. Four switches change its size, keep it closed as read-only, change what a hover does and give the dropdown more room.
- `combobox-field`: a text field that lists the fruits that match its text.
- `combobox-basket`: a dropdown placed on a row that holds the field, a clear button and a chevron. Five switches turn off its keys, its ARIA attributes and its open state, change its `autocomplete` and outline the field.
- `combobox-several`: a list that stays open while several fruits are picked, on a button of the app's own made with `createComboboxTargetProps`. Nine switches change its search field, its icons, its height and what the form gets.
- `combobox-long`: a list of 10,000 numbers that renders only the rows in view, with `createVirtualizedCombobox`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Combobox` section below `Popover`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Search, choose and clear.** `apps/playground/tests/combobox.e2e.ts` drives "a button opens its list, the search narrows it, the keys pass over a sold-out fruit, and the choice reaches the form and can be cleared".
- **Each switch, before and after.** The same file drives "each setting changes the size, the room, what a hover does and whether the list opens".
- **A field.** The same file drives "a field lists what matches its text, stops at the ends without a loop, and Escape closes it".
- **A row as the place.** The same file drives "the dropdown takes the place and the width of the row, and the field in it has the keys".
- **Several values and their switches.** The same file drives "a list picks several fruits for the form, and each setting of its search, its icons, its height and the form's text turns on and off".
- **A field's switches.** The same file drives "the keys, the ARIA attributes, the open state, the autocomplete and the outline of a field in a row turn off and on".
- **Letters, Home and End.** The same file drives "letters typed on a button open its list and select the fruit, and Home and End go to its ends".
- **A long list.** The same file drives "a list of 10,000 numbers renders the rows in view and the keys reach the last one".

## Gotchas

- Focus stays on the target or in the search field. The selected option carries `data-combobox-selected`, and `aria-activedescendant` names it.
- The dropdown of `combobox-select` is in the portal `#combobox-portal`, outside the section.
