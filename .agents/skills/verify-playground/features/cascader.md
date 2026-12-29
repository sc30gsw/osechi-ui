# Cascader

A `Cascader` is a field that chooses one path through options in levels, one column for each level.

## Sub-features

- `cascader-columns`: a delivery area whose value the app holds. `Refuse the area` makes the app keep its value, and the other switches change one prop each.
- `cascader-keys`: the arrow keys go through a column and between columns, and Enter chooses.
- `cascader-search`: a shelf that is found by typing, in a list of whole paths.
- `cascader-form`: a department with its own text for the value, whose values the form sends with commas.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Cascader` section beside the `ComboboxPopover` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Columns and the app's value.** `apps/playground/tests/cascader.e2e.ts` drives "each press opens the next column, the last one chooses, and the app can refuse".
- **Keys, hover and few columns.** `apps/playground/tests/cascader.e2e.ts` drives "the keys go through the columns, the pointer opens them, and few of them are shown".
- **Search and the form.** `apps/playground/tests/cascader.e2e.ts` drives "typing finds a path, and a form sends the values of one".

## Gotchas

- The columns render in a portal, outside the section, so look for their options in the portal that `cascaderPortals` in `cascader-setups.ts` names.
