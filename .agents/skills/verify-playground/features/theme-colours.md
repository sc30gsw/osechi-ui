# Theme colours

A consumer gives a provider a theme with its own palettes, `white` and `black`, and turns the theme's `autoContrast` off. The page paints Buttons that name those palettes and prints what `getThemeColor` and `getContrastColor` give for each.

## Sub-features

- `theme-colours-palette` paints `color="sunset"` in the theme palette's shade 6, salmon, and `sunset.3` in its shade 3.
- `theme-colours-text` draws the sunset Button's text in the theme's `black`, and in its `white` once the theme's `autoContrast` is off.
- `theme-colours-functions` prints `var(--osechi-color-sunset-6)` as `getThemeColor` of `sunset`, and the palette's own contrast token as `getContrastColor` of it, or the white token once the theme's `autoContrast` is off.
- `theme-colours-virtual` paints the `accent` virtual colour as teal in a light island and as grape in a dark one.
- `theme-colours-layers` paints `action`, a virtual colour over `accent`, as the palette that `accent` takes in each island, and follows when `accent` gets other palettes.

## How to get to it (user POV)

- Follow the `Theme colours` link, or scroll to the `Theme colours` section.
- Press `Turn the theme's autoContrast off` to toggle the theme's `autoContrast`.
- Press `Give accent other palettes` to put orange and violet behind `accent` in place of teal and grape.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/theme-colours.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Paint, read, toggle.** `theme-colours.e2e.ts` drives "a Button names a palette of the theme's colors, takes the theme's black and white as its text, and a virtual colour takes one palette in each scheme".
- **Change what lies under.** `theme-colours.e2e.ts` drives "a press gives accent other palettes, and action, a virtual colour over accent, follows in each scheme".

## Gotchas

- A Button's background has a transition, so the test finishes the element's animations before it reads a computed colour.
- The two islands set `data-osechi-color-scheme` themselves, so the drive holds in either page scheme.
- The section's provider writes its theme under `#theme-colours-provider` only, so the page's other Buttons keep the library's palettes.
