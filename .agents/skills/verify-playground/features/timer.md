# Timer

A `Timer` shows a stopwatch or a countdown and holds its controls. `createTimer` drives it, and the page reads the same time from the code.

## Sub-features

- `timer-run`: `Start` counts down from 5 seconds, 0 stops it, and `onComplete` tells the app once.
- `timer-controls`: `Pause` keeps the time, `Resume` goes on, `Reset` puts `startMs` back and `Restart` starts from it.
- `timer-settings`: a new `startMs`, counting up, a shorter `interval` and a `targetMs`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Timer` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Run.** Press `Start`, wait for 0 and press it again. `apps/playground/tests/timer.e2e.ts` drives "from 5 seconds it counts down once started, stops at 0, tells the app, and starts again".
- **Controls.** The same file drives "Pause keeps the time, Resume goes on from it, Reset puts 5 seconds back and Restart starts from them".
- **Settings.** The same file drives "a new start time stops it, Count up counts up, and a target stops it".

## Gotchas

- The time moves while a caption shows. Read it with a poll, and never expect an exact time from a running timer.
- `verify-formal-timer-run` holds each step of the timer, and `verify-component-spec` the parts and props.
