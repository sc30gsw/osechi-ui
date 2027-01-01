# Switch

A `Switch` is the browser's own checkbox with the role `switch`, drawn as a track with a thumb that slides. `Switch.Group` holds the values of several.

## Sub-features

- `switch`: a switch whose state the app holds. Each button changes one prop of it, and `Refuse the change` makes the app keep its state.
- `switch-own`: a switch with `defaultChecked` and a label in its track, in a form with a reset button, and a switch whose app never changes `checked`.
- `switch-group`: three topics whose values the app holds, in the order of the presses. `Take two topics at most` sets the limit.
- `switch-looks`: a switch of its own and a group that holds its own hours. The second row of buttons changes the corners, the icon, the colour and the `autoContrast` of the one, and the size and the locks of the other.
- `switch-agent`: an agent of UI SDK turns a switch on, and cannot turn a read-only one off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Switch` section below `Radio`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/switch.e2e.ts` drives "a press reaches the app and stays only when the app takes it, and each button after the switches changes the switch".
- **Group, limit and reset.** `apps/playground/tests/switch.e2e.ts` drives "a group keeps the order of the presses and stops at its limit, and a form reset brings back the switch's own state and its label alone".
- **Looks, and a group of its own.** `apps/playground/tests/switch.e2e.ts` drives "a switch of its own takes its corners and its icon, and a group of its own joins what it sends and hands down its size and its locks".
- **Text on a light colour.** `apps/playground/tests/switch.e2e.ts` drives "a switch on a light colour takes dark text, and white text once the app turns autoContrast off".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to turn `Wi-Fi` on. `apps/playground/tests/dev/agent-checks.e2e.ts` drives "turns a switch on, and cannot turn a read-only one off".
- **A press before the scripts arrive.** `apps/playground/tests/switch.e2e.ts` drives "a press before the page hydrates stays on a switch of its own, label included, and a switch the app or a group holds shows what they hold".

## Gotchas

- The input lies unseen over the track, so read the look from `.osechi-Switch-track` and press the input by its role.
- The buttons stand after the switches, so a hydration id that shifts inside a switch leaves them dead. Do not move them above.
