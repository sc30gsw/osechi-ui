# UnstyledButton and Loader

An `UnstyledButton` renders a reset native button with `type="button"` that updates its click count, beside an anchor variant with no `type` attribute. A `Loader` row renders the `oval`, `bars` and `dots` shapes with `role="status"`, accessible names, scale sizes and reduced-motion stillness.

## Sub-features

- `unstyled-button-default` renders a native `<button type="button">` that handles clicks and resets browser chrome.
- `unstyled-button-link` renders an `<a>` with `component="a"` and omits `type`.
- `unstyled-button-in-text` takes the bold italic font of the text around it.
- `unstyled-button-padded-link` is an `<a>` whose padding counts inside its 200px width.
- `UnstyledButton form` holds a button with no `type`, which submits nothing, and a `type="submit"` button, which submits the form.
- `loader-shapes` renders `oval`, `bars` and `dots` with `role="status"` and an accessible name.
- `loader-motion` turns the oval, grows each bar a moment after the one before it, and shrinks the middle dot while the outer two grow. The root stands still.
- `loader-reduced-motion` stops all three shapes under `prefers-reduced-motion: reduce`.
- `loader-content` renders a button given as children inside a `<div>`, and a custom loader from `loaders` as the root itself, both open to the pointer.
- `loader-sunset` paints a loader in `sunset`, a palette only its theme defines, at the shade the theme's `primaryShade` names for the light and the dark scheme. Given no colour, it takes the primary at that shade, as the button beside it does.
- `loader-unstyled` draws a loader given `unstyled` at the size of the styled one, standing still.

## How to get to it (user POV)

- Scroll to the `UnstyledButton` and `Loader` sections near the top of the playground page.
- Click `Count action (0)` and confirm the counter increments; inspect the `Loader` shapes with normal and reduced motion.
- Click `Show the next loader` to step the large loader through the oval, the bars, the dots and a custom text, `Unstyle the loader` to drop its styles, `Paint the loader in the sunset colour` and `Show it in the dark scheme` to see the theme's palette, and `Cancel the upload (0)`, the button inside a `Loader`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **UnstyledButton and Loader.** Click the unstyled button, check the anchor variant, and inspect the three loaders with and without `prefers-reduced-motion: reduce`. `apps/playground/tests/buttons-and-loader.e2e.ts` drives "UnstyledButton defaults to type=button, handles clicks, and renders an anchor without type" and "Loader renders oval, bars and dots with role=status and stops animation under reduced motion".
- **What a Loader draws.** Press the button inside a `Loader`, step the large loader through its shapes, unstyle it, and paint one in a palette of its theme. `apps/playground/tests/loader-shapes.e2e.ts` drives "a button inside a Loader counts each press", "the next loader replaces the oval with three bars, three dots and a custom text", "an unstyled Loader keeps its size and stands still", "a Loader given no colour takes the theme's shade of the primary in each scheme, as the button beside it does" and "a Loader takes a palette that only the theme defines, at the shade the theme gives each scheme".
- **UnstyledButton contracts.** Read the button inside bold italic text, the padded link and `UnstyledButton.classes.root`, then click both buttons of the form. `apps/playground/tests/unstyled-button-contracts.e2e.ts` drives "takes the font around it, keeps a padded link at its width, submits a form only with type=submit, and names its root in UnstyledButton.classes".
- **Focus ring.** Press Tab until focus reaches the first `UnstyledButton`, `Button`, `CloseButton`, `Input`, `Accordion.Control`, `Tabs.Tab`, `Tabs.Panel` and `ScrollArea` of a section. `apps/playground/tests/focus-ring.e2e.ts` drives "Tab moves focus into ${component} and draws the 2px ring of the primary colour at ${offset}" for each of them.

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full `UnstyledButton` and `Loader` prop, variable, custom loader, `aria-hidden` and size-scale contracts; this drive proves them live on the hydrated playground page.
