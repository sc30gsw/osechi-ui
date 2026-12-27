# Checkbox

A `Checkbox` is the browser's own checkbox with a label and messages. `Checkbox.Group` holds the values of several, `Checkbox.Card` is a card that takes the press, `Checkbox.Indicator` shows a state, and `CheckIcon` is the tick alone.

## Sub-features

- `checkbox-live`: a box whose state the app holds. Each switch changes one prop of it, and `Refuse the tick` makes the app keep its state.
- `checkbox-own`: a box with `defaultChecked` and a box whose app never changes `checked`, in a form with a reset button.
- `checkbox-group`: three cities whose values the app holds, with a limit of two behind a switch, and a `CheckIcon` beside what is chosen.
- `checkbox-cards`: two cards with an indicator, in a group that holds its own values.
- `settings-of-a-checkbox`: a section of its own, below, with a link in a label, an icon of the app, a card and an indicator that the app holds, and a group in a form. Each switch changes one prop.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Checkbox` section below the text inputs.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/checkbox.e2e.ts` drives "a tick reaches the app and stays only when the app takes it, and each button after the boxes changes the box".
- **Group, limit, cards and reset.** `apps/playground/tests/checkbox.e2e.ts` drives "a group keeps the order of the presses and stops at its limit, a card toggles, and a form reset brings back the box's own tick alone".
- **A press before the scripts arrive.** `apps/playground/tests/checkbox.e2e.ts` drives "a press before the page hydrates stays on a box of its own, and a box the app or a group holds shows what they hold".
- **Link, icon, colours, card and indicator.** `apps/playground/tests/checkbox-settings.e2e.ts` drives "the link in a label leaves the box as it is, and each setting changes the box, the card and the indicator".
- **What a group's settings change.** `apps/playground/tests/checkbox-settings.e2e.ts` drives "each setting of a group changes its label, its message, its presses and what its form sends".

## Gotchas

- The buttons stand after the boxes, so a hydration id that shifts inside a box leaves them dead. Do not move them above.
