# Read-only controls

A `Switch`, a `Checkbox` and two `Radio`s that hold their own state and are `readOnly`, so no press changes them.

## Sub-features

- `read-only-controls`: each control keeps the state it started with, also when it is pressed before the page's scripts arrive.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Read-only controls` section below `Switch`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **A press before and after the scripts arrive.** `apps/playground/tests/read-only.e2e.ts` drives "a press before the page hydrates, or after it, leaves a read-only switch, checkbox and radio as they started".

## Gotchas

- The browser does not lock a read-only checkbox or radio, so each one does change for the moment between an early press and hydration.
