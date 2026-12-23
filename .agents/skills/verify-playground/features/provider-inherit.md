# Theme from the defaults

A provider inside another takes the outer theme, and a switch makes it start from the library's defaults instead.

## Sub-features

- `provider-inherit-on` gives the button under the inner provider the outer theme's variant, corners and primary colour.
- `provider-inherit-off` gives that button the library's own variant, corners and primary colour, and leaves the button of the outer theme as it was.
- `provider-inherit-server` renders the switch under a provider given `inherit={false}` on the server, and hydrates it.

## How to get to it (user POV)

- Follow the `Theme from the defaults` link, or scroll to the `Theme from the defaults` section.
- Press `Leave the outer theme`, then `Follow the outer theme`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Leave, follow.** `apps/playground/tests/provider-inherit.e2e.ts` drives "a button under an inner provider looks as the outer theme says, takes the library's look when inherit is turned off, and the outer look again when it is turned on".
- **Served, then hydrated.** `apps/playground/tests/provider-inherit.test.ts` reads the switch with scripts off and on, and presses it once hydrated.

## Gotchas

- The inner provider writes the library's tokens only under its own `cssVariablesSelector`. Under `:root` the outer theme's tokens would stay.
