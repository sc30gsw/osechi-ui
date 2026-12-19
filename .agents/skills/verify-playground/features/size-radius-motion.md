# Size, radius and motion

A Button shows the control height, 40px on a narrow page and 36px from 48rem. Under a nested provider whose theme sets `defaultRadius` to `xs`, a Button is rounded by `xs` and one given `radius="xl"` by `xl`, while the page's other Buttons keep their own radius. A toggle Button shows and hides a panel through a `Transition` that fades over 400ms, and shows and hides it at once where the user asks for reduced motion.

## Sub-features

- `control-height` gives a Button `--osechi-control-height-sm`, 2.5rem below 48rem and 2.25rem from it.
- `default-radius` rounds a Button under the theme's `defaultRadius` by that step, a `radius` prop by its own step, and a Button outside the provider by its own default.
- `button-motion` transitions a Button's transform, background and shadow, and nothing where the user asks for reduced motion.
- `transition` fades the panel out over its duration and removes it, and fades it back in; under reduced motion it goes and comes with no transition.

## How to get to it (user POV)

- Follow the link `Size, radius and motion` in the section's line, or scroll to the `Size, radius and motion` section.
- Press `Toggle the panel` twice; set the system to reduce motion and press it again.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Height, radius and the shown panel.** Read the section with scripts off and on, at 414 and 1024 pixels wide. `apps/playground/tests/size-radius-motion.test.ts` drives "%s, a Button is the control height the width gives, a theme's defaultRadius rounds the Buttons under its provider and a radius prop wins, and the panel is shown".
- **The toggle, with and without reduced motion.** Press the toggle twice in a usual page and in one that emulates `prefers-reduced-motion: reduce`. `apps/playground/tests/size-radius-motion.e2e.ts` drives "the toggle fades the panel out over its duration and back in, and the Button moves with its transitions" and "where the user asks for reduced motion, the panel goes and comes with no transition, and the Button has none".

## Gotchas

- The step is the visual reference's md, 48rem, and not the library's `md` breakpoint.
- The nested provider writes `--osechi-radius-default` under the section's own `id`, so the page's other Buttons keep 1.5rem.
- With scripts off the panel is shown at rest and the toggle does nothing.
- `verify-visual-spec` and `verify-component-spec` hold the heights, the radius forms, the motion and every named transition; this drive shows them on a page.
