---
name: verify-formal-pace
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/primitives/src/internal-pace-decisions.ts, when a debounced callback, a debounced value and a throttle run a call, as calls come, time passes, maxWait ends, leading changes, a callback throws and the owner goes away, and replays every step of the model's state graph against the debounced and throttled primitives in the browser project. Use when a change edits createDebouncedCallback, createDebouncedState, createDebouncedValue, createThrottledCallback, createThrottledState, createThrottledValue, packages/primitives/src/internal-pace.ts, packages/primitives/src/internal-pace-decisions.ts, packages/primitives/src/internal-paced-state.ts, formal/pace or packages/primitives/tests/support/model-graph.ts.
---

# Verify formal pace

## The promise

A debounced callback runs the last call once none has come for its delay. With `leading` it runs the first call instead and drops the rest, and with `maxWait` a call never waits longer than that. A debounced value does the same, but keeps the last change after a leading one. A throttle runs the first call at once and the last one when its wait ends, at most once in each wait. A call that waits is lost only by a cancel or by an owner that goes away, and nothing runs after that but the one call that `flushOnUnmount` asks for.

`formal/pace/Pace.tla.ts` is the model of that behaviour, with time as ticks. Its steps call the kernel in `packages/primitives/src/internal-pace-decisions.ts`, through which `packages/primitives/src/internal-pace.ts` decides after each signal whether the latest call runs, so tla-ts checks the model's rules on the code that ships. The model writes the timers and the owner itself. `packages/primitives/tests/internal-pace.browser.test.ts` ties the model to the primitives: it takes every step, but for a call that throws in `createDebouncedValue`, through `createDebouncedCallback`, `createDebouncedValue` and `createThrottledCallback` with timers that the test holds, and compares which call ran and which timers are left.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-pace-decisions.ts`: `paceAfter`, `waits` | The pure kernel that decides, after each signal, whether the latest call runs and whether the wait starts again. |
| `packages/primitives/src/internal-pace.ts`: `createPace` | The two timers, the latest call and the cleanup, which the browser replay drives. |
| `packages/primitives/src/create-debounced-callback.ts`, `packages/primitives/src/create-debounced-value.ts`, `packages/primitives/src/create-throttled-callback.ts`, `packages/primitives/src/internal-paced-state.ts` | The primitives the browser replay calls. |
| `formal/pace` | The model `Pace.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/internal-pace.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts` | The browser replay of every step of the graph, from each setting. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-pace
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/pace/Pace.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A call that waits runs, unless a cancel or a disposed owner drops it.
- A call that leading drops never runs because it is quiet, only by a flush, `maxWait` or `flushOnUnmount`.
- A call waits no longer than `maxWait`.
- A throttle runs at most once in a wait, unless its callback throws.
- A timer runs only while a wait goes on, and none is left once it ends.
- Nothing runs once the owner is gone.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The wait is 2 ticks and `maxWait` is none, 1 or 3. The kernel compares no lengths, so other lengths only order the same signals.
- A timer that ends is one step, and two that end in the same tick may come in either order.

## What this does not check

- A change of the wait or of `maxWait` while a call waits, which fixed cases in `packages/primitives/tests/internal-pace.browser.test.ts` hold.
- A call that the callback makes itself, which the same file and the contracts of `verify-component-spec` hold.
- A call that throws in `createDebouncedValue`, which takes no callback.
- The two state primitives, which use the same kernel and are compared with models of their own in their browser tests, and `createThrottledValue`, whose browser test holds fixed cases.
- An option that is still loading, and a flush, a cancel or a call made while the owner is being disposed, which `packages/primitives/tests/internal-pace.browser.test.ts` and the contracts of `verify-component-spec` hold.
