# Playground verification map

This directory is the maintained source for verifying what a user and a consumer's code meet in the playground. Read the index before you drive, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch and teardown follow `Launch` in `../SKILL.md`. A `vp test` run builds the packages and starts the production server on a port the system gives.
- Run `Doctor` in `../SKILL.md` first, and again after any failed drive.
- Never drive a server that this run did not start.

## A change to any of these reaches this map

- `apps/playground`
- `apps/stylex-consumer`
- `e2e.config.ts`
- `e2e.dev.config.ts`
- `e2e.stylex.config.ts`
- `packages/core/build-pipeline.mjs`
- `packages/core/src`
- `packages/primitives/src`
- `scripts/app-server.ts`
- `tests/support`

Step 3 of `open-pull-request` reads this list.

## Driving conventions

- Find elements by role and accessible name first.
- Open a page only through `opened`, or in an e2e test through the `hydrated` fixture.
- Read the names a test shares with a section from its setups module.
- Compare values, never pixels.
- A drive that is recorded as evidence verifies one component at a time: `focusOn` hides the rest of the page and names the component, each feature is switched off and then on, `caption` says before and after what the viewer should see change, and each side is asserted. `apps/playground/tests/overlay.e2e.ts` is the model.
- Merge the files of the features you drive into one `vp test` run, so that one server serves them all, and the e2e files into one `vp run e2e run`.

## Proof and skip reporting

- A feature is driven when each of its sub-features maps to a test that passed in each installed engine.
- Record the report's path and the files you ran with the outcome.
- An engine that is not installed is `verified-unreachable`, with `vp exec playwright install --with-deps <engine>` as its prerequisite.
- Do not report a skipped entry point as verified through a different path.

## Noted apps

- The library installed from its tarball outside the workspace, which `tests/tarball-consumer.test.ts` checks. No feature here drives it.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph that describes what the user sees. Then come exactly four H2 sections in this order:

1. `Sub-features` lists short IDs, with one line for each behaviour.
2. `How to get to it (user POV)` lists every way a user reaches the feature.
3. `Driving it with the playground's tests` starts with `Preconditions:`, then pairs each user action with the test file that drives it and the result a user sees.
4. `Gotchas` lists traps that can waste or invalidate a run, and what the drive leaves out.

## Features

- [Page load](./page-load.md) covers the server's markup, the page with scripts off, hydration, stylesheets, the console and the development build.
- [Consumer styling](./consumer-styling.md) covers a consumer's class, `classes`, `styles`, `unstyled`, changed props, refs, a retheme and the StyleX consumer.
- [Theme and nonce](./theme-and-nonce.md) covers the policy's nonce on every `<style>` and the theme under its selector.
- [Theme defaults](./theme-defaults.md) covers a theme's default props and root class, a Button's own props, `withProps` and a theme change that keeps a field's text and focus.
- [Colour and variants](./colour-variants.md) covers the white and gradient variants, orange, `autoContrast`, a theme's `primaryShade` and `defaultGradient`, a field's focus ring and the disabled look.
- [Size, radius and motion](./size-radius-motion.md) covers the control height and its step at 48rem, a theme's `defaultRadius` and a `radius` prop that wins, Button's motion and a `Transition` with and without reduced motion.
- [UnstyledButton and Loader](./buttons-and-loader.md) covers `UnstyledButton`'s default `type="button"`, polymorphic anchor and click handling, and `Loader`'s `oval`, `bars` and `dots` shapes with `role="status"` and reduced motion.
- [Overlay](./overlay.md) covers `Overlay`'s default dim, colour, opacity, blur, radius and `center`.
- [CloseButton](./close-button.md) covers `CloseButton`'s `subtle` and `transparent` variants, `size`/`iconSize`, click handling and `disabled` state.
- [Colour scheme](./color-scheme.md) covers the scheme buttons, the system's scheme, storage, the pre-paint script, a forced section and a manager held in memory.
- [Scheme change fade](./scheme-fade.md) covers a box that takes the other colour at once on a change of the scheme, `keepTransitions` keeping the fade, a probe that leaves, and every step of its model.
- [CSS variables resolver](./css-variables.md) covers the custom properties a provider's resolver writes for both schemes and for each one, a box in a dark island, and withdrawing the resolver.
- [Colour functions](./colour-functions.md) covers a colour the user types read by `toRgba`, `darken`, `lighten`, `alpha`, `luminance` and `isLightColor`, and a text that is no colour.
- [Theme colours](./theme-colours.md) covers a Button that names a palette of the theme's `colors`, the theme's `black` and `white` as its text with `autoContrast` on and off, `getThemeColor` and `getContrastColor` of each sample, and a virtual colour in a light and a dark island.
- [Direction](./direction.md) covers `DirectionProvider`'s toggle, which writes `dir` on `<html>` and mirrors the page, and a `dir` the page writes itself.
- [Accordion](./accordion.md) covers presses and keys, every step of its model, the panel's handlers, a controlled `multiple` accordion, `keepMounted={false}`, its look and reduced motion.
- [Collapse](./collapse.md) covers the height and the width over the duration, the transition handlers, `keepMounted`, `keepMountedMode` and reduced motion.
- [Portal](./portal.md) covers `Portal`'s shared node, its node of its own, a `target` selector, `OptionalPortal`'s `withinPortal` and `FocusTrap`'s `active`.
- [Input](./input.md) covers `Input` with its sections, loader and clear button, `Input.Wrapper` labelling and describing the Input that holds it as Inputs mount and unmount, `InputBase`, and `Input.Label` and `Input.Placeholder` alone.
- [Text input](./text-input.md) covers the input's look, the error and focus borders and a disabled input.
- [Modal](./modal.md) covers opening, every way to close, focus and typing.
- [Modal built from parts](./modal-parts.md) covers a Modal built from `Modal.Root` and its members, opened, closed by its Close button and by Escape, and kept mounted.
- [Modal stack](./modal-stack.md) covers the dim layer of stacked Modals with the stack off and on, one Escape closing the top Modal, a close under the top and every step of its model.
- [Tabs](./tabs.md) covers clicks, keys, disabled tabs, controlled and held lists, generated ids and a shadow root.
- [Tabs looks](./tabs-looks.md) covers the default, outline and pills variants, a colour with and without `autoContrast`, an inverted list, vertical lists on either side, `grow`, `justify`, a tab's own colour, tab sections and `keepMountedMode`.
- [Primitives](./primitives.md) covers each primitive's value on the server, while the page hydrates and after.
- [Layout](./layout.md) covers `Box`'s style props and the layout components at each breakpoint.
