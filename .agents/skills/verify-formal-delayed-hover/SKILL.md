---
name: verify-formal-delayed-hover
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/delayed-hover-states.ts, which of open and close createDelayedHover calls, and when, as the pointer comes and goes with a delay or none, a delay changes and the component leaves the page, and replays every step of the model's state graph against the built hook in the browser project. Use when a change edits createDelayedHover, packages/core/src/delayed-hover-states.ts, formal/delayed-hover, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal delayed hover

## The promise

`openDropdown` and `closeDropdown` each drop the call that waits and ask for their own, and `clearTimeouts` drops it and asks for nothing. With a delay the call waits for it, and without one it runs at once. So once nothing waits, the last one asked for is the last one that ran. A delay that changes leaves the call that waits. Once the component has left the page nothing runs, whether it waited or is asked for then.

`formal/delayed-hover/DelayedHover.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/delayed-hover-states.ts`, through which `createDelayedHover` decides whether a call runs or waits, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/delayed-hover-model.browser.test.tsx` ties the model to the built hook: it takes every step from every state with fake timers, and compares the calls and the timers left.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/delayed-hover-states.ts`: `askedAfter` | The pure kernel that decides whether a call runs at once or waits. |
| `packages/core/src/create-delayed-hover.ts`: `createDelayedHover` | The hook that steps the kernel and holds the timer, which the browser replay drives. |
| `packages/core/src/access.ts`: `access` | How the hook reads a delay given as an accessor. |
| `formal/delayed-hover` | The model `DelayedHover.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/delayed-hover-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 4 starts. |
| `packages/core/tests/delayed-hover-leaves.browser.test.tsx` | A focused target that leaves the page together with the source of its delays. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-delayed-hover
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/delayed-hover/DelayedHover.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the last call asked for waits, and once nothing waits it is the one that ran.
- A call that runs is always for the last one asked for.
- A changed delay leaves the call that waits.
- A call that waits runs, is dropped by a later one or by `clearTimeouts`, or ends with the component.
- A call made after the component has left the page does nothing, and reads no delay.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model has no length of a delay. The entries of `createDelayedHover` in the component spec hold it.

## What this does not check

- An `open` or `close` that asks again while it runs.
- A delay that is negative or no number, which the browser's timer reads as 0.
