# ColorSchemeToggle

A `ColorSchemeToggle` turns the dark scheme of the playground on and off, and the new scheme spreads over the page as a circle from the button.

## Sub-features

- `color-scheme-toggle-press`: a press draws the other scheme in a growing circle, turns `aria-pressed`, and stores the scheme under the playground's key. A press while the circle grows counts too.
- `color-scheme-toggle-settings`: each switch, `Change at once`, `Grow slowly`, `Own icons`, `Plain surface`, `Large, square and red`, `From indigo to cyan`, `Show a loader` and `Turn the button off`, changes one prop of the button, or the few that its name lists.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ColorSchemeToggle` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press it.** `apps/playground/tests/color-scheme-toggle.e2e.ts` drives "a press spreads the dark scheme as a circle from the button, and the scheme is stored". It holds the circle half way, so that the recording shows both schemes at once.
- **Press it again while the circle grows.** The same file drives "a click on the button while the circle grows counts, and the page ends in the scheme of the last press". It clicks where the button is, because the browser's picture of the page covers the button, and then clicks ten times more.
- **Each switch off, then on.** The same file drives "each setting of the button, off and then on".
- **Tap it twice on a touch screen.** `apps/playground/tests/color-scheme-toggle.test.ts` drives "a tap on the button while the circle grows counts on a touch screen".

## Gotchas

- While the circle grows, a locator's own `click` waits until it has ended, because the page's root takes the pointer. Click with the mouse at the button's place instead.
- The circle is an animation of a part of the browser's view transition, so it is in `document.getAnimations()` and on no element.
- `verify-component-spec` holds each prop, and `verify-formal-color-scheme-toggle` holds which scheme fast presses end in.
