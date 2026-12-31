---
name: verify-formal-transition
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/transition-states.ts, one Transition whose mounted flips at any moment, with an enter and an exit of 0 or longer and with a delay or none, and replays every step of the model's state graph against the built Transition in the browser. Use when a change edits Transition, packages/core/src/transition.tsx, packages/core/src/transition-states.ts, packages/core/src/transition-timing.ts, formal/transition, or packages/core/tests/transition-model.browser.test.tsx.
---

# Verify formal transition

## The promise

A `Transition` whose `mounted` changes waits its delay, shows its child in its out styles for a frame, calls `onEnter`, moves the child to its in styles, waits the duration and calls `onEntered`; an exit does the same towards the out styles and then lets the child go. A side whose duration is 0 settles after its delay with both handlers and no styles in between. A `mounted` that flips back to what the child shows runs nothing, one that flips while the child moves starts the other side, and a `Transition` that leaves the page waits for nothing and calls nothing.

`formal/transition/Transition.tla.ts` is the model of that behaviour: whether the child is mounted, the phase it shows, what the component waits for, the handlers its last step called, whether each side takes no time, and whether there is a delay. Its steps call the kernel in `packages/core/src/transition-states.ts`. So tla-ts checks the model's rules on the code that ships. `packages/core/tests/transition-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `Transition`, with frames and timers the test holds, and reads the child, its styles, the one wait and the handlers.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/transition-states.ts`: `settledPhase`, `transitionStart`, `transitionStep` | The pure kernel `Transition` calls for where a change of `mounted` starts and what the end of each wait brings. |
| `packages/core/src/transition.tsx`: `Transition` | It waits for what the kernel's stage says, one wait at a time, calls the handlers the step names, shows the phase, and cancels its wait on the next change and when it leaves. Only the browser replay covers it. |
| `packages/core/src/transition-timing.ts`: `createTransitionTiming` | The duration and the delay of each side. The browser replay covers the durations and delays a `Transition` is given, not reduced motion or `env="test"`. |
| `formal/transition` | The model `Transition.tla.ts`, its chart setup `Transition.chart.ts` and its view `Transition.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/transition-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-transition
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/transition/Transition.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- At rest the child shows what `mounted` says, and a `mounted` left alone always settles there.
- `onEntered` and `onExited` come only after their `onEnter` and `onExit`, and exactly when the phase settles.
- A flip back to what the child shows runs nothing.
- An enter starts from the out styles, and a child leaves only after its exit, or at once where the exit takes no time.
- A side that takes no time never shows a phase between the two.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The duration and the delay change only at rest in the model. A change while a wait is on holds for the next change of `mounted`; the differential run against the reference drives those.
- The model has no clock: a wait ends when its step is taken.

## What this does not check

- The styles of each named transition, which the `Transition` entries of `verify-component-spec` check.
- Reduced motion and `env="test"`, which the same entries and `packages/core/tests/env.browser.test.tsx` check.
- `Modal`, which `verify-formal-modal` models with its own exit.
