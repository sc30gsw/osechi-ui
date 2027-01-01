# Radio

A `Radio` is the browser's own radio with a label and messages. `Radio.Group` holds the value of several, `Radio.Card` is a card that takes the press, `Radio.Indicator` shows a state, and `RadioIcon` is the dot alone.

## Sub-features

- `radio-group`: three ways to go whose value the app holds, with nothing chosen at first. Each switch changes one prop of the group or of its radios, and `Refuse the choice` makes the app keep its value.
- `radio-own`: two radios of one name with `defaultChecked` on the first, in a form with a reset button, and a radio whose app never changes `checked`.
- `radio-cards`: three cards with an indicator, in a group that holds its own value. `Take Osaka away` disables the one in the middle.
- `radio-looks`: a radio of its own, an indicator alone and two cards the app holds. The second row of buttons changes the icon, colour, corners and size of the radio and the indicator, the error of the radio and the corners and border of the cards. It also locks the radio, disables the radio and the indicator, and clears the indicator.
- `radio-agent`: an agent of UI SDK sees a group as one field with its options, and chooses a radio or a card by its label.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Radio` section below `Checkbox`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each setting off, then on.** `apps/playground/tests/radio.e2e.ts` drives "a choice reaches the app and stays only when the app takes it, and each button after the radios changes the group".
- **Cards, keys and reset.** `apps/playground/tests/radio.e2e.ts` drives "the cards are one tab stop, the arrow keys choose and pass over a disabled card, and a form reset brings back the first seat alone".
- **Looks.** `apps/playground/tests/radio.e2e.ts` drives "a radio of its own, a mark alone and two cards the app holds take each setting of their looks".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to choose in `How to go` and `City to visit`. `apps/playground/tests/dev/agent-checks.e2e.ts` drives "chooses in a group of radios by a label, and among cards".
- **A press before the scripts arrive.** `apps/playground/tests/radio.e2e.ts` drives "a press before the page hydrates stays on radios of their own, and radios the app or a group holds show what they hold".

## Gotchas

- The buttons stand after the radios, so a hydration id that shifts inside a radio leaves them dead. Do not move them above.
