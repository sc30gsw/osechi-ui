# Alert

An `Alert` shows a message that needs attention, with `title`, `icon`, `withCloseButton`, `closeButtonLabel`, `onClose`, `closeButtonProps`, `size`, `color`, `variant`, `autoContrast` and `radius`.

## Sub-features

- `alert-live`: one message whose settings the switches below it change: `Filled`, `Yellow colour`, `White text`, `Small radius`, `Title`, `Icon`, `Close button`, `Extra small`, `Extra large` and `Raise the cross`. A press on its cross calls `onClose`, which turns `Dismissed` on and takes the message off the page.
- `alert-variants`: one message for each variant.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Alert` section below `Skeleton`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting, before and after, then the close.** `apps/playground/tests/alert.e2e.ts` drives "each setting changes the message, and its close button takes it off the page": it captions each switch, reads the colours, the corner, the accessible name and the parts on both sides, puts the pointer on the cross and reads the disc behind it, and closes the message with the keyboard and with the mouse.
- **Size and the props of the cross.** `apps/playground/tests/alert.e2e.ts` drives "size changes the padding, the text, the icon and the cross together, and closeButtonProps change the cross alone".

## Gotchas

- `White text` shows a difference only beside `Filled` and `Yellow colour`.
- The messages of `alert-variants` have `role="note"`, so `alert-live` is the only one with the role `alert`.
- `Dismissed` brings a closed message back: the component never removes itself.
