---
name: verify-formal-focus-within
description: Model-checks with TLC, on a hand-written TLA+ model, what createFocusWithin holds and calls as focus enters its region, moves inside it, leaves it for an element or for nothing, and leaves with a removed element, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-focus-within-decisions.ts that createFocusWithin calls, and against the primitive itself in the browser project. Use when a change edits createFocusWithin, packages/primitives/src/internal-focus-within-decisions.ts, formal/focus-within, tests/formal-differential.test.ts, tests/support/formal-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal focus within

## The promise

`createFocusWithin` calls `onFocus` once when focus enters its region and `onBlur` once when focus leaves it, and nothing while focus moves inside. Focus that leaves for an element outside is told before the code that moved it returns. Focus that leaves for nothing is decided a microtask later, by what the page then holds, so focus that is back inside by then calls nothing. Once nothing waits, `focused` is what the page says.

`formal/focus-within/FocusWithin.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `FocusWithin.cfg`. The model restates the kernel in `packages/primitives/src/internal-focus-within-decisions.ts`, through which `createFocusWithin` decides what it holds after each event and each look at the page. `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. `packages/primitives/tests/create-focus-within.browser.test.ts` ties the model to the primitive: it takes every step from every state with real focus on a real page, and compares the callbacks and the value.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-focus-within-decisions.ts`: `insideAfter` | The pure kernel that decides whether focus is inside after each event and each look at the page. |
| `packages/primitives/src/create-focus-within.ts`: `createFocusWithin` | The primitive that steps the kernel, which the browser replay drives. |
| `formal/focus-within` | The model `FocusWithin.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The kernel replay, and the number of states pinned, 11. |
| `packages/primitives/tests/create-focus-within.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each place focus can be at the start. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-focus-within
```

## What holds

- Focus inside is never missed, and once nothing waits the value is what the page says.
- `onFocus` runs exactly when the value turns true, and `onBlur` exactly when it turns false.
- Focus that leaves for an element outside calls `onBlur` in that same step.
- Focus that comes back inside before the second look calls nothing.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The second look comes from a microtask or from a `MutationObserver`. The model gives both one step, since either looks at the page in the same way.
- The browser replay silences the `focusout` of a removal, so an engine that sends one takes the step of an engine that sends none too.

## What this does not check

- Focus that moves into a frame inside the region, which sends the region no `focusin`.
- The owner of the primitive leaving, by a dispose or by a rerun of the computation it was called in, after which nothing is called. The `createFocusWithin.lifecycle` contracts hold it.
- An event that a widget inside stops, a move in the page of a frame, a region in a shadow root and a ref that moves, which the contracts and tests of `verify-component-spec` and `verify-primitives` hold.
