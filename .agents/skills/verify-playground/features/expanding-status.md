# ExpandingStatus

An `ExpandingStatus` is a small status, such as a call or an upload, that grows in place into a card when it is pressed.

## Sub-features

- `expanding-status-press`: a press of the status grows it into the card, and the page below stays where it is. A control in the card works and leaves it open.
- `expanding-status-close`: a press of the card beside its controls, a press outside and Escape make it small again. Escape gives the focus back to the status.
- `expanding-status-settings`: `Green`, `White text`, `Large` and `Square` change the look, `Slow` changes the time of the movement, and `Keep on outside press` and `Keep on Escape` each take one way to close it away.
- `expanding-status-edge`: a status at the top or the bottom of the screen grows away from that edge.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `ExpandingStatus` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Grow, use, close, then each setting off and on.** `apps/playground/tests/expanding-status.e2e.ts` drives "a press grows the status into a card whose controls work, a press of the card, one outside and Escape make it small again, and each setting changes it": it captions the state before and after each step, and reads `aria-expanded`, the place of the text below, the focus and the look.
- **Each edge.** `apps/playground/tests/expanding-status.e2e.ts` drives "a status at the %s of the screen stays there and grows away from it", once for the top and once for the bottom: it moves the upload there and reads its distance from that edge closed and open.

## Gotchas

- The card covers the page while it is open, so a press of a switch of the section counts as a press outside and closes it.
- The movement has a small overshoot, so the drive waits for the page to settle before it reads a size.
