# Overlay

An `Overlay` renders a dimmed layer that covers its positioned parent, with `color`, `backgroundOpacity`, `gradient`, `blur`, `radius`, `zIndex`, `center` and `fixed`.

## Sub-features

- `overlay-sample` and `overlay-live`: the sample box and the overlay a switch row shows or hides. Each switch, `Overlay`, `Red colour`, `Dim to 0.9`, `Blur the page behind`, `Gradient`, `Centre the content`, `Rounded corners` and `Fixed`, changes one prop of the live overlay. `Half as wide, with padding` sets its `w` and `p`, and `A green overlay inside` renders `overlay-inner`, a second overlay with its own `color`, inside it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Overlay` section below `CloseButton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/overlay.e2e.ts` drives "the overlay darkens the sample when shown and each prop changes it, checked with the prop off and then on": it hides the rest of the page, captions the state before and after each switch, and reads the colour, image, backdrop filter, position, radius and centring of the live overlay on both sides.
- **Padding and an overlay inside another.** The same file drives "an overlay half as wide keeps its padding inside that width, and an overlay inside one with a gradient shows its own colour at its own z-index".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full `Overlay` prop, `--overlay-*` variable, polymorphic `component`/`renderRoot`, `center` and `fixed` contracts; this drive proves them live on the hydrated playground page.
