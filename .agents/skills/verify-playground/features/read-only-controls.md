# Read-only controls

A `Switch`, a `Checkbox` and two `Radio`s that hold their own state and are `readOnly`, so no press changes them. Two more pairs of `Radio`s have one that is `readOnly` and one that is not.

## Sub-features

- `read-only-controls`: each control keeps the state it started with, also when it is pressed before the page's scripts arrive.
- `read-only-mixed-radios`: a press on the free radio of a pair counts, and a press on the read-only one does not.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Read-only controls` section below `Switch`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **A press before and after the scripts arrive.** `apps/playground/tests/read-only.e2e.ts` drives "a press before the page hydrates, or after it, leaves a read-only switch, checkbox and radio as they started, and a free radio beside one takes the press".

## Gotchas

- The browser does not lock a read-only checkbox or radio, so each one does change for the moment between an early press and hydration.
