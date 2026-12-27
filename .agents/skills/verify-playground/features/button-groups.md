# Button groups

A `Button.Group` and an `IconButton.Group` join two buttons and a `GroupSection` that shows a count between them.

## Sub-features

- `button-groups-count`: `Fewer` and `More` count guests from 0 to 8, and `−` and `+` count nights from 1 to 14.
- `button-groups-settings`: `Upright`, `Thick borders`, `Square corners` and `Large` change `orientation`, `borderWidth`, `radius` and `size` in both groups.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Button groups` section below the button states.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Counting.** `apps/playground/tests/button-groups.e2e.ts` drives "the buttons of a group count up and down and stop at the ends of the range".
- **Each switch, before and after.** The same file drives "each setting changes both groups" and reads the rows, widths, borders, corners and heights.

## Gotchas

- `size` and `radius` go on each button and on the section, and `orientation` and `borderWidth` on the group.
- The compact groups and the seams between buttons are in the `Button states` section, which `button-form-and-group.e2e.ts` drives.
