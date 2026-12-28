# Pill

A `Pill` shows one short value, such as a chosen item, and can hold a button that removes it. A `Pill.Group` puts pills in a row.

## Sub-features

- `pill-remove`: the remove button calls `onRemove`, by pointer and by keyboard.
- `pill-remove-hover`: a pill takes its hover colour while the pointer is on its remove button.
- `pill-group-disabled`: a disabled group dims its pills and shows no remove button.
- `pill-group-one-line`: with `wrap` off the pills stay on one line, and their texts are cut.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Pill` section. Three pills have a remove button. `Lock the box` disables the group, and `Keep it on one line` turns its `wrap` off.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Removing pills.** Point at the button of `Rice cakes` and read the colour of its pill. Press the button of `Rice cakes`, reach the one of `Seaweed` with Shift+Tab from `Lock the box`, press Enter on the one of `Green tea`, check `Lock the box`, then uncheck it and press `Put everything back`, and read the pills. `apps/playground/tests/pill.e2e.ts` drives "a remove button takes its pill away, by pointer and by keyboard, and a disabled group shows no remove button".
- **On one line.** Check `Keep it on one line` and press the button of `Seaweed`. The same file drives "a group kept on one line cuts the texts of its pills, and each button still removes its pill".

## Gotchas

- Each remove button is a tab stop named `Remove`. The section names each after its pill with `removeButtonProps`.
- `verify-component-spec` holds each prop. This drive proves the removal on the hydrated page.
