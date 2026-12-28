---
name: verify-formal-modals-manager
description: Model-checks with TLC, on a hand-written TLA+ model, which modals of a ModalsProvider are open, which one it shows and which onClose handlers a close calls, for three modals that open and close while a handler runs, ends or throws, and replays every step of the model's state graph against the kernel in packages/modals/src/internal-order.ts that ModalsProvider calls. Use when a change edits ModalsProvider, packages/modals/src/internal-order.ts, formal/modals-manager, tests/formal-modals-manager-differential.test.ts or tests/support/formal-modals-manager-successors.ts.
---

# Verify formal modals manager

## The promise

A provider keeps its open modals in the order they opened and shows the last one. An id that is open keeps its place when it is opened again. A close calls the handlers of the modals it names, the top one first, and then takes them out. A close asked for while a handler runs takes its modal out and calls no handler. A handler that throws leaves the modals open. After the last close the provider still holds the modal it showed, for the exit transition.

`formal/modals-manager/ModalsManager.tla` is the hand-written TLA+ specification of that behaviour, for three modals. TLC checks every rule of `ModalsManager.cfg`. The model restates the kernel in `packages/modals/src/internal-order.ts`. `tests/formal-modals-manager-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/modals/src/internal-order.ts`: `afterOpen`, `askClose`, `finishClose`, `abandonClose` | The pure kernel: the open modals, the one shown, and the handlers a close calls. |
| `packages/modals/src/modals-provider.tsx`: `ModalsProvider` | The component that calls the kernel and runs the handlers, which the browser tests drive. |
| `formal/modals-manager` | The model `ModalsManager.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-modals-manager-differential.test.ts`, `tests/support/formal-modals-manager-successors.ts` | The kernel replay, and the number of states pinned, 139. |
| `packages/modals/tests/modals-provider.browser.test.tsx` | What the provider renders and which handlers it calls, in every engine. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-modals-manager
```

## What holds

- A modal is listed once, and the shown modal is the one opened last.
- Only modals open when the close is asked for are called. The model runs the handlers of one close as one step, so it does not see a handler that takes out a modal whose own handler has yet to run.
- A handler starts no other handler.
- A close that ends takes out what it named, and one whose handler throws takes out nothing.
- The last modal stays shown after it closes.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three modals stand for any number: each rule speaks of the top, the modal a close names and the rest.
- The handlers of one close run as one step of the model.

## What this does not check

- The dialog itself, its focus and its transition, which `verify-formal-modal` and `verify-modal-protocol` check.
- The page. `apps/playground/tests/modals-manager.e2e.ts` drives cases of it, not every step of the model.
