# HoldConfirm

A `HoldConfirm` of `@osechi/animated` is a button that runs its action only after it has been held, or pressed a second time.

## Sub-features

- `hold-confirm-hold`: a hold fills the button from its start, runs the action once at the end, and the button then shows what became of it.
- `hold-confirm-drift`: a finger that drifts inside the button goes on holding it, and one that leaves it ends the hold.
- `hold-confirm-short-press`: a short press runs nothing and shows how to confirm. A second press then confirms.
- `hold-confirm-keyboard`: Enter and Space hold the button as a pointer does.
- `hold-confirm-refused`: a refused action stays on the button until the next try.
- `hold-confirm-status`: without words an icon shows the status, and an app that holds the status decides what shows.
- `hold-confirm-settings`: each switch below the first button changes one prop.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `HoldConfirm` section. "Server agrees" and "Server refuses" end the action of the first button.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Short press and hold.** Click, then hold for 8 seconds and let go early, then hold for 1. `apps/playground/tests/hold-confirm.e2e.ts` drives "a short press only shows how to confirm, and a hold fills the button and runs the action once".
- **Drift.** Hold for 8 seconds, move within the button, then leave it. The same file drives "a finger that drifts inside the button keeps filling it, and one that leaves it runs nothing".
- **Second press, refusal and keyboard.** The same file drives "a done button rests again, a second press and a held key confirm too, and a refusal stays until the next try".
- **Settings.** The same file drives "each setting changes the button, and gives it back when it is switched off".
- **Icons and a status the app holds.** The same file drives "without words an icon shows the status, and an app that holds the status decides what shows".

## Gotchas

- While it is held the button is drawn at 97% of its size, so read `offsetWidth`, not the box on the screen, to compare widths.
- A press within 500 ms of a short one is ignored, so a drive that confirms with a second press waits longer than that.
- `verify-formal-hold-confirm` holds every order of presses, waits and answers.
