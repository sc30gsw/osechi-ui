# Burger

A `Burger` is a button of three lines that turn into a cross, or into the arrow that `closedState` names, while `opened` is true. The app owns `opened` and names the button.

## Sub-features

- `burger-toggle`: a press or Enter opens and closes the menu under the button, turns the lines and changes `aria-expanded`.
- `burger-settings`: each switch, `Left arrow`, `Extra large`, `Thin lines`, `Red lines`, `Turn slowly` and `Even pace`, changes one prop of it.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Burger` section below `Visually hidden`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open, close, then each setting off and on.** `apps/playground/tests/burger.e2e.ts` drives "a press opens the menu and turns the lines into a cross, the next closes it, and each setting changes the lines": it hides the rest of the page, captions the state before and after each step, and reads the angle, width, height, colour and duration of a line.
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to press `Site menu`. `apps/playground/tests/dev/agent-presses.e2e.ts` drives "presses a Burger, which opens the menu".

## Gotchas

- The lines turn over 250 ms, so a drive waits for the angle and does not read it once.
- `opened` is also the button's `aria-expanded`, so its name stays the same while the menu opens and closes.
