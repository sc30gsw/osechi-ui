# Colour and variants

A row of Buttons shows the white variant on red, the gradient variant with the default gradient and with one of its own, orange beside yellow, and yellow with `autoContrast={false}`. Under a nested provider whose theme sets `primaryShade` and `defaultGradient`, a filled Button paints the theme's shade and a gradient Button draws the theme's gradient. Two fields show the focus ring of a field and the disabled look.

## Sub-features

- `white-variant` paints a Button given `variant="white"` on the surface, and changes its background under the pointer.
- `gradient-variant` draws the default gradient at 45 degrees, and a given `gradient` at its own angle.
- `orange-palette` paints a filled orange Button other than a filled yellow one.
- `auto-contrast` draws the text on yellow other than white, and white with `autoContrast={false}`.
- `primary-shade` paints a filled Button under the theme's `primaryShade` as `color="blue.8"` paints one, and its gradient Button with the theme's `defaultGradient`.
- `field-focus-ring` draws a 2px solid outline with no offset on a focused field.
- `disabled-look` draws a disabled field at half opacity, and Tab passes over it.

## How to get to it (user POV)

- Follow the link `Colour and variants` in the section's line, or scroll to the `Colour and variants` section.
- Point at `White on red`; click `Field with a focus ring`, type, and press Tab.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Variants, palettes and the theme.** Read the section with scripts off and on. `apps/playground/tests/colour-variants.test.ts` drives "white paints the surface, gradient draws the default and a given gradient, orange is not yellow, autoContrast={false} makes the text white, a theme's primaryShade and defaultGradient reach the Buttons under its provider, and a disabled field is half opaque".
- **Focus ring, hover and Tab.** Point at the white Button, click the field, type and press Tab. `apps/playground/tests/colour-variants.e2e.ts` drives "a click in the field draws its 2px focus ring with no offset, typing keeps it, the white Button changes its background under the pointer, and Tab skips the disabled field".

## Gotchas

- The nested provider writes its theme under the section's own `id`, so the page's other Buttons keep shade 6 and the default gradient.
- A field matches `:focus-visible` on a click, as every engine treats a text field, so the drive clicks it.
- `verify-component-spec` and `verify-visual-spec` hold the variant table, the theme's keys and the look for every palette; this drive shows them on a page.
