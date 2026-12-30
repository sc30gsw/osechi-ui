# Styles context

A function given to `classes`, `styles` or `vars` receives what its component works out for itself as the third argument.

## Sub-features

- `styles-context-group`: a `Group` that draws a blue line as wide as the `childWidth` its `vars` function receives. `Add a third day` adds a child.
- `styles-context-pills`: a `Pill.Group` with two pills. A pill puts its text in capitals when the `size` it receives is `xl`, and the group has a dashed outline when it receives `withinInput`. `Make the pills large` and `Move the pills into a field` change the two.
- `styles-context-indicator`: a `FloatingIndicator` whose outline is dashed when it receives `shouldReduceMotion`.
- Three fields with a blue line on each side where text of the wrapper lies: an `Input` given the function, a `TextInput` that a theme's entry gives it, and one that `withProps` fixes it on. `Show the errors` puts text below each.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Styles context` section below `Styles API`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each value, before and after it changes.** `apps/playground/tests/styles-context.e2e.ts` has one test for each component above. It reads the computed style that the function sets on both sides of the change.

## Gotchas

- Every other component gives `undefined`. A field that draws an `Input`, such as `TextInput`, gives `undefined` for the parts that are not in its `Input`, so a function reads `context?.offsetTop`.
- `packages/core/tests/styles-context.browser.test.tsx` holds the values themselves.
