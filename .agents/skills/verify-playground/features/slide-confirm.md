# SlideConfirm

A `SlideConfirm` of `@osechi/animated` is a button that runs its action only after its handle has been slid to the end of the track, or after it has been pressed a second time.

## Sub-features

- `slide-confirm-slide`: the handle follows the pointer. Let go at the end it runs the action once, and let go on the way it goes back.
- `slide-confirm-escape`: Escape gives a slide up.
- `slide-confirm-second-press`: a press runs nothing and shows how to confirm. A second press then confirms, by pointer or by keyboard.
- `slide-confirm-refused`: a refused action stays on the button until the next try.
- `slide-confirm-status`: without words the handle shows the status, and an app that holds the status decides what shows.
- `slide-confirm-settings`: each switch below the first button changes one prop.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `SlideConfirm` section. "Bank agrees" and "Bank refuses" end the action of the first button.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Slide.** Slide on the way and let go, then slide to the end. `apps/playground/tests/slide-confirm.e2e.ts` drives "a handle let go on the way goes back, and a slide to the end runs the action once".
- **Escape, second press, refusal and keyboard.** The same file drives "Escape gives a slide up, two presses and the keyboard confirm too, and a refusal stays until the next try".
- **Settings.** The same file drives "each setting changes the button, and gives it back when it is switched off".
- **Icons and a status the app holds.** The same file drives "without words the handle shows the status, and an app that holds the status decides what shows".

## Gotchas

- The handle travels the width of `.osechi-SlideConfirm-rail`, which is shorter than the button.
- A press within 500 ms of a short one is ignored, so a drive that confirms with a second press waits longer than that.
- `verify-formal-slide-confirm` holds every order of slides, presses, waits and answers.
