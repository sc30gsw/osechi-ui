# Collapse

A `Toggle the collapses` button collapses and expands four `Collapse`s at once: one that animates its height over 400ms and counts its `onTransitionStart` and `onTransitionEnd` calls on the page, one that animates its width in a row, one with `keepMounted={false}` that removes its content once collapsed, and one with `keepMountedMode="display-none"` that also writes `display: none`. Under `prefers-reduced-motion: reduce` each collapses and expands at once.

## Sub-features

- `collapse-expanded` shows every Collapse expanded, at its content's height, with scripts on and off.
- `collapse-height` animates the height between zero and the content's height over `transitionDuration`.
- `collapse-width` animates the width with `orientation="horizontal"`.
- `collapse-flex-row` grows a horizontal Collapse whose string `style` makes it a flex row from no width, and lays it out as that row at rest.
- `collapse-overflow` shows content that reaches past the box while expanded, and cuts it while the size moves.
- `collapse-handlers` calls `onTransitionStart` and `onTransitionEnd` once per change.
- `collapse-keep-mounted` removes the content with `keepMounted={false}` and writes `display: none` with `keepMountedMode="display-none"`.
- `collapse-nested` puts `Ship to` inside `Order details`, each with a button of its own.
- `collapse-motion` turns the fade off with `animateOpacity={false}` and the easing with `transitionTimingFunction`, by the switches `Without the fade` and `At an even speed`.
- `collapse-reduced-motion` collapses and expands at once under `prefers-reduced-motion: reduce`.

## How to get to it (user POV)

- Follow the `Collapse` link, or scroll to the `Collapse` section below `Accordion`.
- Press `Toggle the collapses`, watch the four contents close, and press it again.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Expanded.** Open the page with scripts on and off. `apps/playground/tests/collapse.test.ts` drives "every Collapse shows its content expanded, and the section has its link".
- **Collapse and expand.** Press the toggle twice. `apps/playground/tests/collapse.e2e.ts` drives "the toggle collapses each Collapse over its duration and expands it again, calling its handlers once per change": the height and the width are partway, then the content is hidden, removed or `display: none`, and the counters read 1, then 2.
- **Content past the box.** Look at the words beside the first content, press the toggle, wait for the end, and press it again. `apps/playground/tests/collapse.e2e.ts` drives "content that reaches past the box shows while expanded, and is cut while the size moves".
- **Flex row.** Press the toggle twice and watch the second content widen. `apps/playground/tests/collapse.e2e.ts` drives "a horizontal Collapse that lays its content out as a flex row grows from no width".
- **One inside another.** Open `Order details`, then `Ship to`. `apps/playground/tests/collapse.e2e.ts` drives "a Collapse inside another opens on its own, and the outer one grows with it".
- **Fade and pace.** Press each switch. `apps/playground/tests/collapse.e2e.ts` drives "the fade and the pace of a Collapse each have a setting".
- **Reduced motion.** Press the toggle twice with reduced motion. `apps/playground/tests/collapse.e2e.ts` drives "where the user asks for reduced motion, each Collapse collapses and expands at once".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, the variables, the transitioned properties and the reduced-motion duration; `packages/core/tests/collapse.browser.test.tsx` holds the motion in each engine. This drive proves them on the hydrated page.
- A horizontal Collapse settles at `width: auto`, so it sits in a `Group` row, where auto is the content's width.
