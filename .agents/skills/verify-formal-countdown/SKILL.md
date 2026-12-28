---
name: verify-formal-countdown
description: Model-checks with TLC, on a hand-written TLA+ model, what createCountdown counts and calls as it starts, stops, resets and ticks on time or late, and as targetDate, countStart and interval change, with and without autoStart, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-countdown-decisions.ts that createCountdown calls, and against the primitive itself in the browser project with a clock moved by hand. Use when a change edits createCountdown, packages/primitives/src/internal-countdown-decisions.ts, formal/countdown, tests/formal-countdown-differential.test.ts, tests/support/formal-countdown-successors.ts, packages/primitives/tests/support/clock.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal countdown

## The promise

`createCountdown` calls `onComplete` when a run ends at 0, or when a start or a new `targetDate` finds no time left, and only again after it has run again. A `stop` or `reset` that leaves 0 does not call it. While it runs, one timer waits for the next tick, no later than the end. A tick gives the time left to the nearest interval, however late it comes, and plans a later one. An invalid `targetDate`, or a `countStart` of `NaN` without a `targetDate`, gives 0, and neither runs nor completes. A change of `countStart` leaves a running countdown alone.

`formal/countdown/Countdown.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Countdown.cfg`. The model restates the kernel in `packages/primitives/src/internal-countdown-decisions.ts`, through which `createCountdown` takes every step. `tests/formal-countdown-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. `packages/primitives/tests/create-countdown.browser.test.ts` ties the model to the primitive: it takes every step of the graph with a clock and a timer moved by hand, and compares the count, whether it runs, the callbacks and when the next tick is due.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-countdown-decisions.ts`: `begun`, `started`, `stopped`, `restored`, `changedFrom`, `ticked`, `idleCountdown` | The pure kernel that takes each step from the countdown, the clock and the options. |
| `packages/primitives/src/create-countdown.ts`: `createCountdown` | The primitive that steps the kernel, sets the timer and calls the callbacks, which the browser replay drives. |
| `formal/countdown` | The model `Countdown.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-countdown-differential.test.ts`, `tests/support/formal-countdown-successors.ts` | The kernel replay, and the number of states pinned, 4994. |
| `packages/primitives/tests/create-countdown.browser.test.ts`, `packages/primitives/tests/support/clock.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-countdown
```

## What holds

- `onComplete` runs when a run ends at 0 or a step finds no time left to run, and never twice with no run between.
- A running countdown has time left and one tick to come, no later than its end.
- A tick is at most half an interval from the time left, but for one before the end whose nearest line is the end or later. That one gives the time from the line before it, so never 0. The tick it plans comes later.
- A tick before the end never finishes the countdown.
- A tick at the end or after it stops the countdown at 0.
- With a `targetDate` a running countdown ends at that date.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model's clock takes whole steps and only goes forward. A timer fires at any instant from the one it is due.
- One option changes at a time. The primitive's own tests change two at once.

## What this does not check

- A command called from `onTick` or `onComplete`, a clock set back, the split into days and hours, and what the server renders, which the contracts and tests of `verify-primitives` hold.
