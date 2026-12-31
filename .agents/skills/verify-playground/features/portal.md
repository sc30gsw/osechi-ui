# Portal

`Portal` and `OptionalPortal` render their children in a node of the body, the shared node, a node of their own, an element a selector names or an element of a frame, and `FocusTrap` moves focus into its element and holds Tab there while it is active.

## Sub-features

The section has seven switches, each off or on, and the drive captions the state before and after each one.

- `Own node` (on at the start): a `Portal` with `reuseTargetNode={false}` renders `portal-own-content` in a node of its own that carries its `id` and `class` and gives it to `ref`; off removes it.
- `Shared node`: a `Portal` without a target renders `portal-shared` in the one `data-osechi-shared-portal-node` of the body, which takes neither the `id` nor the `class` the Portal is given.
- `Selector target`: a `Portal` with a `target` selector renders `portal-selected` in the target box.
- `Frame target`: a `Portal` whose `target` is the body of the frame's document renders `portal-framed` in the frame.
- `Move the paragraph`: an `OptionalPortal` moves `portal-moving` from the source box to the target box when `withinPortal` is on and back when it is off.
- `Hold focus`: a `FocusTrap` moves focus into the `Focus trap` group when it turns on and holds Tab there while focus is inside; a press outside still takes focus out. With it off, Tab runs out of the group.
- `Start on a hidden element`: with `Hold focus` turned on, focus first goes to the hidden text of a `FocusTrap.InitialFocus` in the group and to no button. With it off, the first button takes it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Portal` section below `Collapse`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

The drives isolate the section with `focusOn` and caption each check with `caption`, as `features/README.md` asks; `Own node` is on at the start because the consumer's ref drive needs one Portal root on a fresh page.

- **Portals.** `apps/playground/tests/portal.e2e.ts` drives "each portal lands where it should, checked with its switch on and off": `Own node` starts on and is checked on, off and on again, and the other four are checked off and then on. The shared and own portals' content is read through its parent node, the selector target and the moving paragraph through the box that holds them, and the framed paragraph through the frame.
- **Focus trap.** `apps/playground/tests/portal.e2e.ts` drives "a focus trap holds focus in its box while Hold focus is on, and lets go while it is off": it presses Tab from the first button with the trap off, then turns it on and presses Tab four times and reads that focus never rests on an element outside the box (resting on the body, where the page's last Tab stop sends it, is allowed).
- **Focus put outside the trap.** `apps/playground/tests/focus-trap-contracts.e2e.ts` drives "Tab stays in the box while Hold focus is on, a press on a button outside takes focus out of it, and with Hold focus off Tab leaves the box": with the trap on, Tab and Shift+Tab wrap at the ends of the group, a press on `After the trap` focuses that button and focus stays there, and a press on `First in the trap` puts Tab back in the group; Escape lets go and Tab leaves the group.
- **First focus on a hidden element.** `apps/playground/tests/focus-trap-initial-focus.e2e.ts` drives "goes to hidden text in place of the first button, and Tab then goes to that button": it turns the trap on with `Start on a hidden element` off and then on, and reads the text and the width of the focused element.

## Gotchas

- A `Portal` renders on the client only, so its content is absent from the server's markup; the drives wait for hydration.
- `verify-component-spec` holds the full `Portal`, `OptionalPortal` and `FocusTrap` prop contracts; this drive proves them live on the hydrated playground page.
