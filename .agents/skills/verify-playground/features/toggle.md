# Toggle

A `Toggle` is a button that stays on or off. It holds its state itself, or its owner holds it through `active` and `onActiveChange`.

## Sub-features

- `toggle-press`: a click, Enter and Space each turn an uncontrolled Toggle over.
- `toggle-controlled`: a controlled Toggle asks its owner and changes only when `active` does.
- `toggle-disabled`: a disabled Toggle takes no click, as a button and as a link.
- `toggle-width`: a Toggle is a square, and `autoWidth` makes it as wide as its content.
- `toggle-variant`: `light` tints an active Toggle, and `filled` paints it solid.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Toggle` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press.** Click "Bold", then press Enter and Space on it, and read `aria-pressed` and the "Last asked" status after each. `apps/playground/tests/toggle.e2e.ts` drives "a click, Enter and Space each turn an uncontrolled Toggle over".

- **Controlled.** Click "Mute" and read the "Sound" status, press "Refuse changes", click "Mute" again and read that both stay. `apps/playground/tests/toggle.e2e.ts` drives "a controlled Toggle changes only when its owner does".

- **Disabled.** Turn "Bold" and the link "Follow" on, press "Disabled", click both, and read that both stay on. `apps/playground/tests/toggle.e2e.ts` drives "a disabled Toggle takes no click, as a button and as a link".

- **Width.** Read the width and the height of "Bold", press "Auto width", and read them again. `apps/playground/tests/toggle.e2e.ts` drives "autoWidth makes a square Toggle as wide as its content and its padding".

- **Variant.** Read the background of "red", press "Filled", and read it again. `apps/playground/tests/toggle.e2e.ts` drives "the filled variant paints an active Toggle solid".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the props, `--toggle-*` variables, variants and states of `Toggle`; this drive proves them live on the hydrated playground page.
