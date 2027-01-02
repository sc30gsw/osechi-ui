---
name: verify-formal-close-guard
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/close-guard-states.ts, when a Modal or a Drawer with two close guards calls onClose, as the user asks to close it, each guard answers in turn, at once or late, the asked guard leaves the page, and the app closes and opens it meanwhile, and replays every step of the model's state graph against the built Modal and Drawer in the browser project. Use when a change edits createModalCloseGuard, createDrawerCloseGuard, packages/core/src/close-guard-states.ts, packages/core/src/close-guards.ts, packages/core/src/close-guard-in.ts, packages/core/src/modal-context.ts, packages/core/src/drawer-context.ts, how packages/core/src/modal-base.ts asks to close, formal/close-guard, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal close guard

## The promise

When the user asks to close a Modal or a Drawer, its guards are asked one after the other. `onClose` runs once, and only after the last guard allows it. A refusal ends the request, so the next one asks from the first guard again. While a guard has not answered, asking again does nothing. An answer that comes after the app closed the layer does nothing, also when the layer is open again by then. A guard that leaves the page while it is asked no longer holds the layer: the user can ask again. Its answer still counts until they do. A closed layer asks no guard.

`formal/close-guard/CloseGuard.tla.ts` is the model of that behaviour for two guards. Its steps call `afterAnswer`, the kernel through which `createCloseGuards` decides what an answer does, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/close-guard-model.browser.test.tsx` ties the model to the built Modal and Drawer: it takes every step from every state, and compares the calls of `onClose` and the guards that wait for an answer.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/close-guard-states.ts`: `afterAnswer` | The pure kernel that decides what an answer does. |
| `packages/core/src/close-guards.ts`: `createCloseGuards` | The list of guards and the request that waits, which the browser replay drives. |
| `packages/core/src/close-guard-in.ts`, `packages/core/src/create-modal-close-guard.ts`, `packages/core/src/create-drawer-close-guard.ts` | How a component inside the layer adds a guard and asks to close. |
| `packages/core/src/modal-base.ts`: `createModalBase` | That a close the user asks for goes through the guards, and that a close of the app forgets the request. |
| `formal/close-guard` | The model `CloseGuard.tla.ts`, its chart setup and its view. |
| `packages/core/tests/close-guard-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, on a Modal and on a Drawer. |
| `packages/core/tests/close-guard.browser.test.tsx` | Every way the user closes a layer, guards that answer at once, throw, refuse or leave the page, and a guard that asks in a nested Modal. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-close-guard
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/close-guard/CloseGuard.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the last guard's permission calls `onClose`, and only while the layer is open.
- A refusal ends the request and calls nothing.
- An answer to a request that ended, because the app closed the layer or the user asked again after the guard left the page, does nothing.
- A closed layer waits for no guard.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The app of the model leaves `opened` as it is when `onClose` runs. Closing is a step of its own.
- When the asked guard leaves the page, the other one leaves too, and two new ones take their place at once, so a late permission asks the first of them. The replay also presses the button of the closed layer in the step `appCloses`, which must ask no guard.
- At most one forgotten answer is still to come. The model takes no second one until the first has landed.

## What this does not check

- Which presses and keys ask to close, which `verify-formal-modal`, `verify-formal-drawer` and `close-guard.browser.test.tsx` hold.
- Three guards or more.
- A guard that comes or leaves while another is asked, which `close-guard.browser.test.tsx` holds.
