---
name: verify-formal-modal-stack
description: Model-checks with TLC, on a hand-written TLA+ model, the order of the Modals of a Modal.Stack for three Modals that open, close, close all and close on Escape, replays every step of the model's state graph against the kernel in packages/core/src/modal-stack.ts that Modal.Stack calls and against the playground's three stacked Modals in every engine. Use when a change edits Modal, Modal.Root, Modal.Overlay, Modal.Stack, createModalsStack, packages/core/src/modal-base.ts, packages/core/src/modal-stack.ts, packages/core/src/modal-stack-provider.tsx, formal/modal-stack, tests/formal-differential.test.ts, tests/support/formal-successors.ts, the playground's Modal stack section or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal modal stack

## The promise

The Modals that name themselves with `stackId` inside one `Modal.Stack` form an ordered stack. A Modal that opens goes on top, a Modal that is open again keeps its place, a close takes out the one Modal it names, and a close of all empties the stack. Only the top Modal is uncovered: every Modal under it is hidden, its overlay and its content, so the page shows one backdrop and one dialog. One Escape closes the top Modal of the stack alone.

`formal/modal-stack/ModalStack.tla` is the hand-written TLA+ specification of that behaviour, for three Modals. TLC checks every rule of `ModalStack.cfg`. The model restates the kernel in `packages/core/src/modal-stack.ts`, which `Modal.Stack` calls to keep its order and to say which Modal is covered. `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the stack and the covered set the kernel gives are those the model takes. `apps/playground/tests/modal-stack.model.e2e.ts` ties the model to the page: from each of the 16 states, it opens, closes and presses Escape in the playground's three stacked Modals, in every engine, and compares the open dialogs and the one overlay drawn with the model.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/modal-stack.ts`: `stackAfter`, `topOf`, `isCovered` | The pure kernel `Modal.Stack` calls for the order of its Modals and the Modal that is covered. |
| `packages/core/src/modal-base.ts`: `createModalBase`, `packages/core/src/ModalOverlay.tsx`: `ModalOverlay` | `Modal.Root`, and `Modal` through it, puts its `stackId` in the nearest `Modal.Stack` while it is open, takes it out when it closes, and gives `Modal.Overlay` and `Modal.Content` the covered flag, which hides the overlay under `data-covered` and the content under `data-hidden`. A covered Modal takes no Escape that `packages/core/src/modal-escape.ts` hands on. |
| `packages/core/src/modal-stack-provider.tsx`: `ModalStack`, `packages/core/src/modal-stack-context.ts`: `ModalStackContext`, `packages/core/src/create-modals-stack.ts`: `createModalsStack` | `Modal.Stack` keeps its order with `stackAfter` and answers whether a Modal is covered with `isCovered`, and gives both to its Modals through `ModalStackContext`. `createModalsStack` opens and closes the Modals it names. Only the page replay covers them. |
| `formal/modal-stack` | The model `ModalStack.tla` with its `.cfg`, its chart setup `ModalStack.chart.ts` and its view `ModalStack.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 16. |
| `apps/playground/src/sections/modal-stack-setups.ts`, `apps/playground/src/sections/ModalStackSection.tsx`, `apps/playground/tests/modal-stack.model.e2e.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every step of the graph from the empty stack, against the built playground. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-modal-stack
```

## What holds

- A Modal is in the stack once, and the stack holds only the three Modals.
- A Modal that opens goes on top, and one that is open again keeps its place.
- A step never reorders the Modals it leaves in the stack.
- Only the top Modal is uncovered, and a lone Modal is never covered.
- One Escape closes the top Modal alone.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three Modals stand for any number: each rule speaks of the top, the Modal under it and the rest.
- The model holds one stack. Each stack of a page, and each Modal outside a stack, answers an Escape by itself, so the step of one stack says nothing of the others. The SDK tells one Modal of the Escape, and `packages/core/src/modal-escape.ts` asks the rest, which `packages/core/tests/modal-stack.browser.test.tsx` pins.
- The page's order of the stack is the app's own record of the order it opened the Modals in, so the replay finds which Modal an Escape closed from the dialogs that stay open.

## What this does not check

- The Modal's own look, focus and light dismiss, which `verify-modal-protocol`, `verify-visual-spec` and `verify-component-spec` check.
- Modals that open and close while their exit transition runs.
