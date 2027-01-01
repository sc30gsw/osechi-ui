# Notification

A `Notification` is a message with a title, a coloured line, an icon or a loader before the text, a button for an action such as undo, and a close button that tells the app to remove it.

## Sub-features

- `notification-live`: a message whose settings the buttons below it change. `Icon`, `Light icon` and `Bare icon` change what stands before the text, `Loading` shows the loader, `Action` adds the button `Undo the order`, `Action at the bottom` puts it under the text, `Closed` is what the app holds after a press on the close button, and `Undone` what it holds after the action, when `Your order is back in the basket.` stands in its place. A press on the one that is on brings the message back.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Notification` section below `DataList`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Close and settings.** `apps/playground/tests/notification.e2e.ts` drives "each setting changes the message, and its close button takes it off the page by the mouse and by the keyboard".
- **Action.** The same file drives "an action stands beside the message or under it on a phone, and tells the app by the mouse and by the keyboard".

## Gotchas

- `Light icon` wins over `Bare icon` when both are on, and neither shows without `Icon`.
