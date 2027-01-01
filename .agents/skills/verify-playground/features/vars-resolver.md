# Variables of a component

`Button.varsResolver(theme, props, context)` gives the CSS variables that a `Button` with those props writes. An app puts them on an element of its own. Each component that has CSS variables of its own has the same function.

## Sub-features

- A `Button`, and beside it a link that is no part of the library and takes its height, padding, font size and radius from the button's variables. `Make both large` changes the size of both.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Variables of a component` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The link follows the button.** `apps/playground/tests/vars-resolver.e2e.ts` compares four computed styles of the two before and after the change.

## Gotchas

- `packages/core/tests/vars-resolver.test.ts` holds each function to the variables its component writes.
