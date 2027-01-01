# Custom parts

An app makes its own parts from `@osechi/core/ui-sdk`. The app installs `@osechi/core` and no package of the SDK.

## Sub-features

- `Delete`: a dialog of the SDK on `Button` and `Paper`. `Locked` has the app's own handler stop the press.
- `Mute`: a behaviour that the app writes with `definePrimitive`, on `Button`.
- `Favourite`: a part with the styles API, made with `createParts` from `@osechi/core/authoring`.
- The `Mail` tabs: a tooltip of the SDK on each `Tabs.Tab`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Custom parts` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The dialog.** `apps/playground/tests/custom-parts.e2e.ts` drives "a dialog made of Button and Paper opens and closes, and the app's own handler can stop it".
- **The buttons.** `apps/playground/tests/custom-parts.e2e.ts` drives "a button with a behaviour of the app's own, and one with the styles API, stay pressed".
- **The tabs.** `apps/playground/tests/custom-parts.e2e.ts` drives "a tooltip added to a tab shows on hover, and the tab still selects".

## Gotchas

- The dialog and the tooltip render in a portal, outside the section.
