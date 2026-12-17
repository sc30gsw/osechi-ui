# Scheme change fade

A user changes the colour scheme and the page switches at once, with no fade between the two. With `keepTransitions` on, the transitions of the page stay, so a box fades over the time of its transition.

## Sub-features

- `scheme-fade-off` turns the page's transitions off for the moment the browser takes to apply a change, so a box with a 3 second transition on its colour shows the other colour at once.
- `scheme-fade-keep` keeps the transitions on while `Keep transitions` is checked, so the box is part way between the two colours a little after the press, and reaches the other after 3 seconds.
- `scheme-fade-probe` lets go of what a component holds when the probe leaves the page, and turns nothing off for a probe that is gone.
- `scheme-fade-model` agrees with `formal/transition-stop/TransitionStop.tla` at every step from every state it reaches.

## How to get to it (user POV)

- Follow the `Scheme change fade` link, or scroll to the `Scheme change fade` section.
- Press `Switch the scheme of the fade section` with `Keep transitions` off, then on.
- Press `Remove the probe` and `Add the probe`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/transition-stop.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Off then on.** `apps/playground/tests/transition-stop.e2e.ts` drives "a change of the scheme turns the box's colour at once, and with keepTransitions the box fades over the time of its transition".
- **Every step of the model.** `apps/playground/tests/transition-stop.model.e2e.ts` replays each change, removal, addition and switch of `Keep transitions` from each of the 4 states a page shows.

## Gotchas

- The style that turns the transitions off lives until the browser has drawn two frames after the scheme is written, so the page counts the times it was added in `Times the page's transitions were turned off`, and the tests read that count, not the style.
- The box's colour is read through its computed style, which follows a running transition, so a read a little after the press sees the fade part way.
- `verify-formal-transition-stop` holds the rules against the model; `verify-color-scheme` holds the scheme itself.
