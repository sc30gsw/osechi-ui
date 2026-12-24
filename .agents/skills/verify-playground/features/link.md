# Link

A `Link` renders an `a` in the library's font, with `underline` and the props of `Text`: `size`, `truncate`, `lineClamp`, `inline`, `inherit`, `variant` with `gradient`, and `textWrap`.

## Sub-features

- `link-always`, `link-hover`, `link-not-hover` and `link-never`: one link for each value of `underline`, inside a sentence.
- `link-live`: a link in a narrow bold text. Each switch, `Size xl`, `Gradient`, `Clamp to one line` and `Inherit from the box`, changes one prop of it.
- `link-opened`: how often the link that is a button has run its handler.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Link` section below the `Text` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The underline.** `apps/playground/tests/link.e2e.ts` drives "draws its underline under the pointer and away from it as underline says" on each of the four links.
- **Each prop off, on, then off.** "changes its look with each prop, checked with the prop off, on, and off again" reads the font size, weight, underline, background image and display of the live link on both sides of each switch.
- **Its use.** "shows its focus ring, goes to its address on Enter, and acts as a button when it is one" tabs to a link, follows it with Enter and presses the button.

## Gotchas

- `verify-component-spec` holds every prop, value and `--text-*` variable. This drive proves them on the hydrated page.
