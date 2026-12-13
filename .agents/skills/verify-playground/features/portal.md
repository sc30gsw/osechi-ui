# Portal

`Portal` and `OptionalPortal` render their children in a node of the body, the shared node, a node of their own or an element a selector names, and `FocusTrap` holds focus in its element while it is active.

## Sub-features

- `portal-shared`: a `Portal` without a target renders in the one `data-osechi-shared-portal-node` of the body.
- `portal-own-content`: a `Portal` with `reuseTargetNode={false}` renders in a node of its own that carries its `id` and `class`, and gives it to `ref`.
- `portal-selected`: a `Portal` with a `target` selector renders in the element it names.
- `portal-in-place`: an `OptionalPortal` with `withinPortal={false}` renders where it stands.
- `Focus trap`: the buttons of a `FocusTrap` that the `Hold focus` toggle activates.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Portal` section below `Collapse`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Portals.** Read the parent of each portal's content. `apps/playground/tests/portal.e2e.ts` drives "portals render in the shared node, a node of their own, the selected element and in place".
- **Focus trap.** Press `Hold focus`, press Tab past the last button of the trap and read where focus is, then press the toggle again and do the same. `apps/playground/tests/portal.e2e.ts` drives "a focus trap holds focus in its element while it is active, and lets go when it is not".

## Gotchas

- A `Portal` renders on the client only, so its content is absent from the server's markup; the drives wait for hydration.
- `verify-component-spec` holds the full `Portal`, `OptionalPortal` and `FocusTrap` prop contracts; this drive proves them live on the hydrated playground page.
