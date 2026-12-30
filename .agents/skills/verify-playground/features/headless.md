# Headless

`HeadlessOsechiProvider` gives the parts below it their behaviour without the library's look. A theme can then give them the look of the app.

## Sub-features

- The library's look, no look, and the look of the app's theme on the same seven parts.
- A tab opens its panel with no look.

## How to get to it (user POV)

- Scroll to the `Headless` section and press `No look` or `The app's own look`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each look, before and after the press.** `apps/playground/tests/headless.e2e.ts` presses each button. It counts the elements that have a class, opens the second tab, and reads the background that the app's theme gives.

## Gotchas

- `packages/core/tests/headless-provider.test.tsx` checks that every component writes no class and no variable, and `headless-provider.browser.test.tsx` holds the behaviour.
- The page loads the library's stylesheet, so the base rules of the page still apply.
