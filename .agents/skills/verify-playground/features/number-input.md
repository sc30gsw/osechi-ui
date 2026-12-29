# NumberInput

A `NumberInput` takes a number, writes it with separators, a prefix and a suffix as it is typed, and steps it up and down.

## Sub-features

- `number-format`: the separators, the prefix, the suffix and the fixed decimals follow each key.
- `number-step`: the arrow keys and the controls step the number, Shift steps it ten times as far, and the field keeps the focus.
- `number-bounds`: leaving the field brings the number back inside `min` and `max`, and `clampBehavior="strict"` refuses the key that would pass them.
- `number-held`: the app holds the number and hears each new one.
- `number-outside`: `handlersRef` gives the app the steps for a button of its own.
- `number-bigint`: a big integer keeps every digit.
- `number-hold`: a control held down on a phone repeats its step, stops at the release and opens no keyboard.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `NumberInput` section below the textareas.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Price and cups.** Type into `Price`, press the control of `Cups of tea`, type past its bound, and type into `Percent`. `apps/playground/tests/number-input.e2e.ts` drives "write a price as it is typed, step it with keys and controls, and keep it inside its bounds".
- **App.** Press Shift and an arrow in `Room temperature`, press the button below `Counter`, and step `Serial number`. `apps/playground/tests/number-input.e2e.ts` drives "give their app each number, take steps from a button outside, and hold a big integer".
- **Rules.** Step `Length of the river` with Alt and an arrow and with PageUp, step `Floor of the hotel` past 12, type a minus and a 4 into it, and leave zeros in `Code of the door`. `apps/playground/tests/number-input.e2e.ts` drives "write other separators and groups, refuse what the app refuses, and keep the zeros of a code".
- **Phone.** Hold the plus of `Portion` on a screen 390 pixels wide. `apps/playground/tests/number-input.e2e.ts` drives "a held press on a phone repeats the step and opens no keyboard".

## Gotchas

- The controls have no accessible name, because the arrow keys do the same. Find them by `data-direction`.
