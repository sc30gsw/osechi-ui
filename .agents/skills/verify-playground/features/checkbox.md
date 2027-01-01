# Checkbox

A `Checkbox` is the browser's own checkbox with a label and messages. `Checkbox.Group` holds the values of several, `Checkbox.Card` is a card that takes the press, `Checkbox.Indicator` shows a state, and `CheckIcon` is the tick alone.

## Sub-features

- `checkbox-live`: a box whose state the app holds. Each switch changes one prop of it, and `Refuse the tick` makes the app keep its state.
- `checkbox-own`: a box with `defaultChecked` and a box whose app never changes `checked`, in a form with a reset button.
- `checkbox-group`: three cities whose values the app holds, with a limit of two behind a switch, and a `CheckIcon` beside what is chosen.
- `checkbox-cards`: two cards with an indicator, in a group that holds its own values.
- `checkbox-looks`: a box, an indicator alone, a card for every topping above the toppings and a card of its own. Buttons change the icon, colour, corners, size and error of the box and the look of the rest. The card shows a dash while some of the toppings are ticked and not all.
- `checkbox-group-settings`: a group in a form that shows what it sent, with buttons that lock, disable and enlarge the group and change what stands between its values.
- `checkbox-agent`: an agent of UI SDK ticks a box and a card, is told of a tick the app refuses, and cannot tick a disabled box.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Checkbox` section below the text inputs.
- Scroll on to the `Checkbox looks` section for the looks and the settings of a group.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/checkbox.e2e.ts` drives "a tick reaches the app and stays only when the app takes it, and each button after the boxes changes the box".
- **Group, limit, cards and reset.** `apps/playground/tests/checkbox.e2e.ts` drives "a group keeps the order of the presses and stops at its limit, a card toggles, and a form reset brings back the box's own tick alone".
- **Looks.** `apps/playground/tests/checkbox-looks.e2e.ts` drives "a checkbox and a mark alone take each setting of their looks" and "a card for every topping is partly ticked until all are, a press on it ticks or clears them all, and a card of its own keeps what the user chose".
- **Settings of a group.** `apps/playground/tests/checkbox-looks.e2e.ts` drives "a group sends its values with the form, joined as it is told, and each setting reaches its boxes".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to tick `Send me the newsletter` and `Airport bus`. `apps/playground/tests/dev/agent-checks.e2e.ts` drives "ticks a box and a card, is told of a tick the app refuses, and cannot tick a disabled box".
- **A press before the scripts arrive.** `apps/playground/tests/checkbox.e2e.ts` drives "a press before the page hydrates stays on a box of its own, and a box the app or a group holds shows what they hold".

## Gotchas

- The buttons stand after the boxes, so a hydration id that shifts inside a box leaves them dead. Do not move them above.
