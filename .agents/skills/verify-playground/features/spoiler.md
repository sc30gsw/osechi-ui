# Spoiler

A `Spoiler` cuts content that is taller than `maxHeight`, fades the cut edge while it is collapsed, and draws a control below it that shows the rest and hides it again.

## Sub-features

- `spoiler-recipe`: a recipe of three lines whose state the app holds. `Show two lines` changes `maxHeight`, `Short recipe` leaves content that fits, `No label once open` gives `hideLabel={null}`, and `Refuse` makes the app keep its state.
- `spoiler-terms`: notes that hold their own state, expanded at first, with a control named by `showAriaLabel` and `hideAriaLabel`, no motion, and a button that moves the focus to the control through `controlRef`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Spoiler` section below `DataList`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Presses and settings.** `apps/playground/tests/spoiler.e2e.ts` drives "a press shows the rest of the recipe and another hides it, by the mouse and by the keyboard, and each setting changes what shows".

## Gotchas

- The control is before the content in the document and below it on the page, so Tab reaches it before a link in the content.
