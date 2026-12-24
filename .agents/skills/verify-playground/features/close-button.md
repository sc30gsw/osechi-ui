# CloseButton

A `CloseButton` renders a circular icon button with `type="button"`, `subtle` and `transparent` variants, scale and numeric `size`, `iconSize`, `radius`, custom `icon` and `disabled` state. `CloseIcon` is its cross alone, for use beside text.

## Sub-features

- `cb-default`: default `subtle` variant with `type="button"`, accessible name and click counter.
- `cb-transparent`: `transparent` variant with `lg` size and custom `iconSize`.
- `cb-disabled`: native `disabled` and `data-disabled` attributes blocking a click on a button that has a click handler.
- `cb-icon-size`: an `iconSize` in percent, a share of the button, or in em, a multiple of its font size.
- `cb-close-icon`: a `CloseIcon` beside text, at `size="1em"` and, with `Larger close icon` on, `size="2em"`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `CloseButton` section below `UnstyledButton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **CloseButton variants, click and disabled state.** Click the default `CloseButton` and verify its counter increments, inspect the `transparent` and `lg` button attributes, and confirm the disabled button carries both `disabled` and `data-disabled`. `apps/playground/tests/close-button.e2e.ts` drives "CloseButton renders subtle and transparent variants, handles click, and respects disabled".

- **Enabled and disabled clicks.** Click the enabled `CloseButton` and read its counter, then click the disabled one, which has the same handler, and read the same count. `apps/playground/tests/close-button.e2e.ts` drives "a click on an enabled CloseButton counts, and a click on a disabled one does not".

- **Icon at half the size.** Read the width of the button that has `size="xl"` and `iconSize="50%"`, and the width of its icon. The button is 44px wide and the icon 22px. `apps/playground/tests/close-button.e2e.ts` drives "an iconSize of 50% draws the icon at half the button's size".

- **Icon in em.** Read the width of the last button, which has `size="xl"` and `iconSize="2em"`, and the width of its icon. The button is 44px wide and the icon 32px. `apps/playground/tests/close-button.e2e.ts` drives "an iconSize of 2em draws the icon at twice the button's font size".

- **The bare icon.** Read the width and the height of the cross beside `Closed`, 16px, then press `Larger close icon` and read them again, 32px. `apps/playground/tests/close-button.e2e.ts` drives "a CloseIcon beside text is as wide as its size says and has no name of its own".

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full `CloseButton` prop, `--cb-*` variable, polymorphic `component`/`renderRoot`, custom `icon` and focus-ring contracts; this drive proves them live on the hydrated playground page.
