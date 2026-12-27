# Details of the layers

A cover over an order, a shade over a picture, a note that waits before it shows, a trap for the focus, a line with a direction of its own and a note in a node of its own.

## Sub-features

- `layer-details-stack`: a `LoadingOverlay` that tells the app each step as it comes and goes, a button that ends it, and an `Overlay` under a tag. A stamp stands over the cover and the tag over the shade, until a button lifts each to another `zIndex`.
- `layer-details-behaviour`: a `Transition` that waits, moves at one speed and stays in the page or leaves it, a `FocusTrap` that gives its element and lets go when either of its two buttons is pressed, a `DirectionProvider` that starts from the right and does not follow the page, and a `Portal` whose node takes a style.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Details of the layers` section below `Popover`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Stack.** `apps/playground/tests/layer-details.e2e.ts` drives "a cover tells each step of its way, and the cover and a shade take a place in the stack".
- **Behaviour.** `apps/playground/tests/layer-details.e2e.ts` drives "a note waits before it fades in and stays in the page or leaves it, a trap gives its element, a line takes a direction of its own and a portal's node takes a style".

## Gotchas

- The cover stays until `Finish the save` is pressed. It covers `Save the order`, so press the other button.
