---
name: verify-formal-timer-run
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/timer-states.ts, what createTimer shows and calls as it starts, pauses, resets, restarts and ticks on time or late, and as countdown, startMs, targetMs and interval change, with and without autoStart, and replays every step of the model's state graph against the built hook in the browser project with a clock moved by hand. Use when a change edits createTimer, Timer, packages/core/src/timer-states.ts, packages/core/src/timer-span.ts, formal/timer-run or packages/core/tests/timer-run-model.browser.test.tsx.
---

# Verify formal timer run

## The promise

`createTimer` counts up or down from `startMs`. A run ends at `targetMs`, or at 0 for a countdown without one, and calls `onComplete` once. While it runs, one timer waits for the next tick, no later than the end. A tick counts all the time since the last one, however late it comes, and plans a later one. A pause keeps the exact time, and a start goes on from it. A new `startMs` or `countdown` stops the timer at the new start. A new `targetMs` or `interval` shows nothing new until the next tick.

`formal/timer-run/TimerRun.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/timer-states.ts`, through which `createTimer` takes every step. So tla-ts checks the model's rules on the code that ships. `packages/core/tests/timer-run-model.browser.test.tsx` ties the model to the hook: it takes every step of the graph with a clock and a timer moved by hand, and compares the time, whether it runs or is paused, the callbacks and when the next tick is due.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/timer-states.ts`: `idleTimer`, `reset`, `restarted`, `started`, `paused`, `ticked`, `changedFrom` | The pure kernel that takes each step from the timer, the clock and the options. |
| `packages/core/src/timer-span.ts`: `endOf`, `leftAt`, `countedAt` | Where a run ends, and how much of it is counted and left. |
| `packages/core/src/create-timer.ts`: `createTimer` | The hook that steps the kernel, sets the timer and calls the callbacks, which the browser replay drives. |
| `formal/timer-run` | The model `TimerRun.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/timer-run-model.browser.test.tsx` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-timer-run
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/timer-run/TimerRun.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- `onComplete` runs only when a run, a start or a restart reaches the end, and never twice with no run between. A stopwatch without `targetMs` never completes.
- A running timer has one tick to come, later than now and no later than its end.
- Neither a late tick nor a pause loses time.
- A stopwatch shows the exact time at a tick. A countdown shows `startMs` less each whole `interval` that has passed, and its end once it is there.
- A new `startMs` or `countdown` puts the timer back and stops it.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model's clock takes whole steps and only goes forward. A timer fires at any instant from the one it is due. A browser can run one a little early, and `createTimer` takes up to 4 ms as on time before the kernel sees it. The entry `createTimer.clock.early` in `packages/core/spec/createTimer.ts` checks that.
- One option changes at a time, or none ever does, which is the setup the chart draws.

## What this does not check

- A command called from `onTick` or `onComplete`, a clock set back, options that are not finite or not whole, `progress`, the split into units and the parts, which the entries of `packages/core/spec/createTimer.ts` and `packages/core/spec/Timer.ts` hold.
