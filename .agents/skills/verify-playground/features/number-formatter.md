# NumberFormatter

A `NumberFormatter` shows a number with the groups, separators and signs a market uses.

## Sub-features

- `number-formatter-market`: the prefix, the suffix, the separators and the size of the groups change together.
- `number-formatter-decimals`: long decimals are rounded, and short ones are filled with zeros.
- `number-formatter-sign`: the minus sign can be left out.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `NumberFormatter` section. The buttons under the lines pick a market and change the decimals and the sign.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Markets and decimals.** Press each button and read the three lines. `apps/playground/tests/number-formatter.e2e.ts` drives "change their groups, separators and signs as the user picks a market and the decimals".

## Gotchas

- `verify-component-spec` holds each prop, and `packages/core/tests/number-format.test.ts` holds the texts for generated numbers. This drive proves the change on the hydrated page.
