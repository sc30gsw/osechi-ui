# Theme settings

A row of switches each gives one provider one setting, and the box, button and text under it take the setting: a larger scale, other breakpoints, other font weights, the default cursor on a button, fainter disabled parts, font smoothing, when the focus ring shows, the app's own look for a focus and for a press, a height the app keeps in the theme's `other`, and other names for the parts or none. Pressing a switch again takes its setting back.

## Sub-features

- `theme-scale` draws the parts half as large again, and leaves a length of the app's own.
- `theme-breakpoints` lays the dishes in two columns, from a width under a name of the app's own, until the page is 120em wide.
- `theme-font-weights` draws the button's label with `fontWeights.medium` and the text with `fontWeights.regular`.
- `theme-cursor-type` gives the button the default cursor.
- `theme-disabled-opacity` draws the disabled button at an opacity of 0.25 instead of 0.5.
- `theme-font-smoothing` gives the text the theme's font smoothing.
- `theme-focus-ring` shows the ring after a press too, or at no focus.
- `theme-interaction-classes` gives the button the app's own look at the keyboard's focus, and in place of its shrinking at a press.
- `theme-own-sizes` gives the heading a padding and a font size under a name of the app's own.
- `theme-font-family` gives the heading the theme's `fontFamily`.
- `theme-long-palette` paints a button with the twelfth shade of a palette of the theme.
- `theme-other` makes the hero as tall as the theme's `other.heroHeight`, which its `style` function reads.
- `theme-read` prints what a component reads from the theme: the provider's hero height, the page's medium space and the library's large one, in pixels.
- `theme-part-names` names the parts `menu-of-ours-Button-…` for a `classNamesPrefix`, and leaves the names out with `withStaticClasses={false}`, while the button keeps its look.

## How to get to it (user POV)

- Open the `Theme settings` section and press a switch, such as `Heavier medium, lighter regular`, then press it again.
- Press `Read the part names of the button above`, and read the line below it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting.** Press each switch and press it again. `apps/playground/tests/theme-settings.e2e.ts` drives "each switch gives the provider one setting, the parts below it take it, and pressing it again takes it back".
- **Focus and press.** Move to the button by the keyboard, and hold it with the mouse, under each switch. The same file drives "focusRing sets when the ring shows, and the two class names give the app's own look in its place".
- **Names, shades and font.** Press the switches of the sizes and the font. The same file drives "a size under the app's own name, a twelfth shade and the theme's font reach a heading and a button".
- **Scale.** Press `Everything half as large again`. The same file drives "scale draws the button and the text half as large again, and leaves the app's own length".
- **Reading the theme.** Press `Taller hero, from the theme's other` and read the last line of the section. The same file drives "a component reads the theme of its provider, over the page's theme and the library's own sizes".
- **Breakpoints.** Press `Three columns on wide screens only`. The same file drives "breakpoints give a name of the library's another width and add one of the app's own".

## Gotchas

- The part names are not reactive on the page: the line shows them as they were when the button was pressed, so press it again after each switch.
- Browsers take font smoothing on macOS only, so the drive reads the token and not the drawn text.
- A provider's `classNamesPrefix` also names the parts of the button that reads the names. The drive finds everything by role and name, never by a part's class.
