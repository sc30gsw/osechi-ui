# Listbox

A `Listbox` is a list of options that stays open on the page. People choose one, or several with `multiple`.

## Sub-features

- `listbox-choose`: a press or Enter chooses an option, and a press on the chosen one leaves none.
- `listbox-keyboard`: Tab reaches the list once, and the arrow keys, Home, End and letters move in it.
- `listbox-multiple`: several options at once, up to a limit.
- `listbox-search`: a field above the list finds options, and keeps the chosen ones it hides.
- `listbox-settings`: the side of the tick, aligned labels, the size, an error, a list to read and a list turned off.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Listbox` section. The buttons under the two cards change the settings.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Choices, keys, search and settings.** Press the ferries, move with the keys, find a stop, then press each button. `apps/playground/tests/listbox.e2e.ts` drives "chooses by press and by key, keeps what a search hides, and follows its settings".

## Gotchas

- The setting buttons add up: a setting stays on until its button is pressed again.
- The text of the search stays after a choice. Clear it before a case that reads every stop.
