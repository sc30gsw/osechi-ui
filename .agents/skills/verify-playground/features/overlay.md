# Overlay

An `Overlay` renders a dimmed layer that covers its positioned parent, with `color`, `backgroundOpacity`, `gradient`, `blur`, `radius`, `zIndex`, `center` and `fixed`.

## Sub-features

- `overlay-default`: the default 0.6 black layer covering a positioned parent.
- `overlay-centered`: a red layer at 0.3 opacity with a 2px blur, a radius and its child centred.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Overlay` section below `CloseButton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Overlay look and centring.** Read the data flags of both layers, the variables of the centred one and its child's text. `apps/playground/tests/overlay.e2e.ts` drives "Overlay carries no data flag by default, and the centred one carries its variables and content".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full `Overlay` prop, `--overlay-*` variable, polymorphic `component`/`renderRoot`, `center` and `fixed` contracts; this drive proves them live on the hydrated playground page.
