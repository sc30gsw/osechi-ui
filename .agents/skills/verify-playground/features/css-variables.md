# CSS variables resolver

A consumer gives a provider a function that returns custom properties, and the page shows them: the same variable takes a colour in the light scheme and another in the dark scheme, and a gap holds in both.

## Sub-features

- `css-variables-give` writes `variables` on the section's selector, so a box reads a gap of 24 px, and `light` and `dark` as a colour for each scheme, so the box in the light scheme shows the light colour.
- `css-variables-scheme` follows the nearest scheme: pressing the switch changes the box's colour, and a box in an island that has the dark scheme keeps the dark colour while the section is light.
- `css-variables-withdraw` takes everything away when the provider is given no resolver, so both boxes show the fallback of their `var()`.

## How to get to it (user POV)

- Follow the `CSS variables resolver` link, or scroll to the `CSS variables resolver` section.
- Press `Give the provider a resolver`, then `Switch the scheme of the resolver section`, then `Withdraw the resolver`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/css-variables-resolver.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Give, switch, withdraw.** `css-variables-resolver.e2e.ts` drives "a resolver gives a box the colour of its scheme and a gap, the scheme switch changes the colour, a dark island keeps its own, and withdrawing the resolver takes them away".
- **A value that opens a bracket.** The same file drives "a value whose number runs into an open bracket is left out, and every value after it in the provider's style stays".

## Gotchas

- The drive starts with the case a user describes first: give the resolver, see the light colour and the gap, then switch the scheme and see the dark colour.
- The colours are read through computed style, so the test polls until the provider's style has been added after a press.
- The island is a plain element with `data-osechi-color-scheme="dark"`, so it needs no provider of its own.
