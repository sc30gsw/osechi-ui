# MaskInput

A `MaskInput` keeps what is typed in a pattern, such as a phone number, a date or a card number.

## Sub-features

- `mask-type`: the plain characters of the pattern come by themselves as the slots fill, and Backspace and undo step over them.
- `mask-complete`: the app hears the characters alone once the last slot is filled.
- `mask-slots`: the slots show on focus, or always, each with its own character.
- `mask-auto-clear`: a value that is not complete goes as the focus leaves.
- `mask-modify`: the value decides the pattern, such as one for a brand of card.
- `mask-transform`: letters are written as capitals, and a token of its own leaves some out.
- `mask-held`: the app holds the characters without the pattern.
- `mask-phone`: text that a phone's keyboard writes at once fills the pattern.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `MaskInput` section below the textareas.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Phone number.** Type into `Phone number`, erase, undo, and finish the number. `apps/playground/tests/mask-input.e2e.ts` drives "write the plain characters of a phone number as its digits are typed, erased and undone".
- **Card and app.** Type half of `Card expiry`, a number into `Payment card`, letters into `License plate`, and erase in `Postal code`. `apps/playground/tests/mask-input.e2e.ts` drives "change the mask with the value, clear a date that is not complete, and keep what the app holds".
- **Phone.** Fill `Phone number` at once on a screen 390 pixels wide. `apps/playground/tests/mask-input.e2e.ts` drives "a phone's keyboard, which sends no keys, still fills the mask".

## Gotchas

- A typed key sends no `input` event. Read the value or the calls of the app.
