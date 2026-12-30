# ThemeIcon

A `ThemeIcon` draws an icon on a square ground in the colours of a palette.

## Sub-features

- `theme-icon-variant`: `Light` sets `variant`.
- `theme-icon-color`: `Teal` sets `color`.
- `theme-icon-size`: `Large` sets `size`, and the corners grow with it.
- `theme-icon-radius`: `Round` sets `radius`.
- `theme-icon-unstyled`: `Unstyled` leaves the icon with no ground.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Theme icon` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** Read the size, the ground and the corners on both sides of each switch. `apps/playground/tests/theme-icon.e2e.ts` drives "changes its variant, its colour, its size and its corners, and loses its ground when it is unstyled".

## Gotchas

- `verify-component-spec` holds each prop and `verify-visual-spec` the colours in both schemes. This drive proves the icon on the hydrated page.
