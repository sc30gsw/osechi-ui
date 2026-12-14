# Portal

`Portal` and `OptionalPortal` render their children in a node of the body, the shared node, a node of their own or an element a selector names, and `FocusTrap` holds focus in its element while it is active.

## Sub-features

The section has five switches, each off or on, and the drive captions the state before and after each one.

- `Own node` (on at the start): a `Portal` with `reuseTargetNode={false}` renders `portal-own-content` in a node of its own that carries its `id` and `class` and gives it to `ref`; off removes it.
- `Shared node`: a `Portal` without a target renders `portal-shared` in the one `data-osechi-shared-portal-node` of the body.
- `Selector target`: a `Portal` with a `target` selector renders `portal-selected` in the target box.
- `Move the paragraph`: an `OptionalPortal` moves `portal-moving` from the source box to the target box when `withinPortal` is on and back when it is off.
- `Hold focus`: a `FocusTrap` holds focus in the `Focus trap` group while it is on; with it off, Tab runs out of the group.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Portal` section below `Collapse`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Both drives isolate the section with `focusOn` and caption each check with `caption`, as `features/README.md` asks.

- **Portals.** `apps/playground/tests/portal.e2e.ts` drives "each portal lands where it should, checked with its switch off and then on": it reads the parent of each portal's content with each switch off and on.
- **Focus trap.** `apps/playground/tests/portal.e2e.ts` drives "a focus trap holds focus in its box while Hold focus is on, and lets go while it is off": it presses Tab from the first button with the trap off, then turns it on and presses Tab four times and reads that focus never rests on the button after the box.

## Gotchas

- A `Portal` renders on the client only, so its content is absent from the server's markup; the drives wait for hydration.
- `verify-component-spec` holds the full `Portal`, `OptionalPortal` and `FocusTrap` prop contracts; this drive proves them live on the hydrated playground page.
