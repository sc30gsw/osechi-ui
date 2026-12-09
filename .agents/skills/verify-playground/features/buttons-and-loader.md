# UnstyledButton and Loader

An `UnstyledButton` renders a reset native button with `type="button"` that updates its click count, beside an anchor variant with no `type` attribute. A `Loader` row renders the `oval`, `bars` and `dots` shapes with `role="status"`, accessible names, scale sizes and reduced-motion stillness.

## Sub-features

- `unstyled-button-default` renders a native `<button type="button">` that handles clicks and resets browser chrome.
- `unstyled-button-link` renders an `<a>` with `component="a"` and omits `type`.
- `loader-shapes` renders `oval`, `bars` and `dots` with `role="status"` and an accessible name.
- `loader-reduced-motion` sets `animation-name: none` on all three shapes under `prefers-reduced-motion: reduce`.

## How to get to it (user POV)

- Scroll to the `UnstyledButton` and `Loader` sections near the top of the playground page.
- Click `Unstyled action (0)` and confirm the counter increments; inspect the `Loader` shapes with normal and reduced motion.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **UnstyledButton and Loader.** Click the unstyled button, check the anchor variant, and inspect the three loaders with and without `prefers-reduced-motion: reduce`. `apps/playground/tests/buttons-and-loader.e2e.ts` drives "UnstyledButton defaults to type=button, handles clicks, and renders an anchor without type" and "Loader renders oval, bars and dots with role=status, sizes, and stops animation under reduced motion".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full `UnstyledButton` and `Loader` prop, variable, custom loader, `aria-hidden` and size-scale contracts; this drive proves them live on the hydrated playground page.
