# Theme defaults

A provider's theme gives the Buttons under it a default `variant` and `size` and a class on their root. A Button given its own `variant` and `size` keeps them, a Button that `Button.withProps` fixes as a link renders an `<a>` with its `href` and its own size over the theme's, and a switch changes the theme's default variant while a text input under the same provider keeps its text and focus.

## Sub-features

- `theme-default-props` gives a Button given nothing the theme's default `variant` and the height of its default `size`, and the class `classes.root` names.
- `theme-caller-wins` keeps the `variant` and `size` a Button gives itself over the theme's.
- `theme-with-props` renders the `withProps` link as an `<a>` with its `href`, the declared height of the size `withProps` fixes over the theme's, and the theme's `variant`.
- `theme-change-keeps-children` moves every Button that takes the theme's `variant` to the new default when the theme changes, and keeps the text and focus of a text input under the same provider.
- `theme-styles` gives a Button the colour in the theme's `styles`, and a Button with its own `c` keeps that.

## How to get to it (user POV)

- Read the `Theme defaults` section, its line of values, and the buttons `Variant and size from the theme`, `Variant and size of its own` and the link `Link from withProps`.
- Type in `Text kept across a theme change`, then press `Switch the theme's default variant`, and press it again.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Defaults, own props and withProps.** Read the section with scripts off and on. `apps/playground/tests/theme-defaults.test.ts` drives "a Button given nothing takes the provider's default variant, size and root class, one given its own keeps them, and the withProps link renders an <a> with its href and the declared height of its own size over the theme's".
- **Theme change.** Type in the field and press the switch twice. `apps/playground/tests/theme-defaults.e2e.ts` drives "typing in the field and pressing the switch moves the Buttons that take the theme's variant to its new default, keeps the field's text and focus, the variant a Button gives itself, and the withProps link an <a> with its href and the declared height of its own size".
- **The theme's styles.** The same file drives "a Button takes the colour of the theme's styles, and the c of one Button wins over it".

## Gotchas

- The switch prevents the default of its `mousedown`, so a click on it leaves focus in the field; a drive that focuses the switch by the keyboard moves focus away by its own action.
- The e2e drive reads the token with `expectedLiteral`, because the `expected` fixture writes a sentinel value for every token on `:root`, so a video of a drive that uses it shows those colours and not the page's.
- The size is read as the computed height against the `--osechi-control-height-*` token, since a Button writes its size as custom properties and no `data-size`. An `<a>` is inline, so the link declares that height without rendering it; the check still shows `withProps` beating the theme's size.
- `verify-component-contract` holds the theme's defaults and classes for every component, and `packages/core/tests/theme-change.browser.test.tsx` holds the kept children for every themed export.
