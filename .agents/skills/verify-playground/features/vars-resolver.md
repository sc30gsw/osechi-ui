# Variables of a component

`Button.varsResolver(theme, props, context)` gives the CSS variables that a `Button` with those props writes. An app puts them on an element of its own. Most components that have CSS variables of their own have the same function; `awaitsVarsResolver` in `packages/core/spec/shared.ts` names the ones that do not yet. The function fills an unset prop with the library's default, and not with the theme's `defaultProps`.

## Sub-features

- A `Button`, and beside it a link that is no part of the library and takes its height, padding, font size, radius and colours from the button's variables. `Make both large` changes the size of both, and `Paint both green` their colours.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Variables of a component` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The link follows the button.** `apps/playground/tests/vars-resolver.e2e.ts` compares the computed size and the computed colours of the two before and after each change.

## Gotchas

- `packages/core/tests/vars-resolver.test.ts` holds each function to the variables its component writes.
- With `variant="gradient"` the background variable holds the gradient itself, so an app reads it in `background` and not in `background-color`.
- `packages/core/tests/vars-resolver.browser.test.tsx` holds the colours that each function gives to the colours that its component paints, in two themes and both schemes.
