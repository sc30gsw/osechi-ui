# Notification

A `Notification` is a message with a title, a coloured line, an icon or a loader before the text, and a close button that tells the app to remove it.

## Sub-features

- `notification-live`: a message whose settings the buttons below it change. `Icon`, `Light icon` and `Bare icon` change what stands before the text, `Loading` shows the loader, and `Closed` is what the app holds after a press on the close button.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Notification` section below `DataList`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Close and settings.** `apps/playground/tests/notification.e2e.ts` drives "each setting changes the message, and its close button takes it off the page by the mouse and by the keyboard".

## Gotchas

- `Light icon` wins over `Bare icon` when both are on, and neither shows without `Icon`.
