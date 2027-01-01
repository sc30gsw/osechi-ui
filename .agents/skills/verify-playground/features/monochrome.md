# Monochrome

`color="monochrome"` paints a part black in the light scheme and white in the dark, with the other of the two as its text. One switch puts it on every coloured part of the section.

## Sub-features

- Buttons in every variant, and an `IconButton`.
- `Checkbox`, `Radio`, `Switch`, `Chip`, `Burger` and `Slider`.
- `Badge`, `Avatar`, `ThemeIcon`, `Indicator`, `Code`, `Text`, `Mark`, `Highlight`, `Alert` and `Blockquote`.
- `Tabs`, `Progress`, `Divider` and `Loader`.

Each group stands twice, once in the light scheme and once in the dark.

## How to get to it (user POV)

- Scroll to the `Monochrome` section and press `Paint every part in monochrome`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each group, before and after the press.** `apps/playground/tests/monochrome.e2e.ts` has one test for each group. Before the press a part of the group has a hue in both schemes, and after it none has.

## Gotchas

- `packages/core/tests/monochrome.browser.test.tsx` holds the exact colours, the theme's `white`, `black` and `primaryColor`, and a virtual colour.
- The `default` variant takes no colour, so it looks the same before and after.
