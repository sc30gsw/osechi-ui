---
name: verify-formal-timers
description: Model-checks with TLC, on a hand-written TLA+ model, what createTimeout, createInterval and createIdle wait for as they are started, stopped, toggled, retimed and disposed, as their callbacks start or stop them, and as the user acts, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-timer-decisions.ts that the three call, and against the primitives themselves in the browser project. Use when a change edits createTimeout, createInterval, createIdle, packages/primitives/src/internal-timer.ts, packages/primitives/src/internal-timer-decisions.ts, formal/timers, tests/formal-timers-differential.test.ts, tests/support/formal-timers-successors.ts, packages/primitives/spec/fake-clock.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal timers

## The promise

At most one timer waits for each hook. A `start` while one waits keeps its wait. A timeout calls once and an interval calls again and again. `active` is true exactly while the interval ticks. A user who is not idle is always being waited for. A changed delay restarts a running interval, an idle wait and a timeout with `autoInvoke`, and starts no stopped interval. After the owner is disposed nothing waits, is called or changes.

`formal/timers/Timers.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Timers.cfg`. The model restates the kernel in `packages/primitives/src/internal-timer-decisions.ts`, through which the three hooks decide whether to schedule, cancel or leave their timer.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-timer-decisions.ts`: `timerWork` | The pure kernel that turns a command into work on the timer. |
| `packages/primitives/src/internal-timer.ts`: `oneShotTimer`, `repeatingTimer` | The one timer each hook holds, which cancels itself once its owner is disposed. The browser replay drives it through the hooks. |
| `packages/primitives/src/create-timeout.ts`, `packages/primitives/src/create-interval.ts`, `packages/primitives/src/create-idle.ts` | The hooks that step the kernel. |
| `formal/timers` | The model `Timers.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-timers-differential.test.ts`, `tests/support/formal-timers-successors.ts` | The kernel replay, and the number of states pinned, 61. |
| `packages/primitives/tests/internal-timer.browser.test.ts`, `packages/primitives/spec/fake-clock.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, on a clock the test moves. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-timers
```

## What holds

- For a timeout and an interval with `autoInvoke` on and off, and an idle wait that starts idle and not, with delays of one and two units.
- For a callback that calls nothing, `start`, or `stop` or `clear`.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- One unit of the model is 100 ms of the test's clock, and a wait ends at the end of a unit.

## What this does not check

- In the model and its replays, an owner disposed before its effects ran, and a length or `autoInvoke` that is still loading. The other tests of `packages/primitives/tests/internal-timer.browser.test.ts` hold those.
- The browser's own clock, a callback that throws, the arguments of `start`, commands of one tick, `autoInvoke` read again, and which events count as activity. The contracts and tests of `verify-primitives` hold those.
