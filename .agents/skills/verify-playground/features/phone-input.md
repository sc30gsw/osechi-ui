# PhoneInput

A `PhoneInput` takes a telephone number and writes it the way its country does. A button in the field shows the country and opens the list of countries.

## Sub-features

- `phone-type`: the digits get the spaces and marks of the country, and the dial code chooses the country.
- `phone-country`: the button opens the list, the search narrows it, and another country keeps the digits.
- `phone-flag`: the app draws a round flag for each country in the list and for the chosen one in the button.
- `phone-preferred`: some countries come first, above a line.
- `phone-extension`: an `x` starts an extension.
- `phone-held`: the app holds the number, and an edit it refuses goes.
- `phone-national`: the field hides the dial code, and the app hears the number without it.
- `phone-names`: the app names the countries, and decides between two with one dial code.
- `phone-touch`: text that a phone's keyboard writes at once is written in the format, and the list fits a narrow screen.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PhoneInput` section below the masked fields.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Number and country.** Type a number into `Mobile number`, then press its button, search and press Enter. `apps/playground/tests/phone-input.e2e.ts` drives "write a number in the format of its country, which the digits and the list choose".
- **Extension and app.** Type an extension into `Office number`, type a digit too many into `Number the app holds`, type into `Number inside Britain`, and change the country of `Number with local names`. `apps/playground/tests/phone-input.e2e.ts` drives "take an extension, keep what the app refuses out, and give the app a national number".
- **Flags.** Press the country button of `Office number` and choose Canada. `apps/playground/tests/phone-input.e2e.ts` drives "show the round flag of each country in the list and of the chosen one in the button".
- **Phone.** Fill `Mobile number` at once on a screen 390 pixels wide and press its button. `apps/playground/tests/phone-input.e2e.ts` drives "a phone's keyboard, which sends no keys, still fills the number, and a finger picks a country".

## Gotchas

- Each field keeps its list in the page while it is closed. Look for the list that shows.
