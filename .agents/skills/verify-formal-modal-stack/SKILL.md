---
name: verify-formal-modal-stack
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/modal-stack.ts, the order, the depth, the hidden ones and the one overlay of the Modals of a Modal.Stack for three Modals that open, close, close all, close on Escape and leave, and replays every step of the model's state graph against the playground's three stacked Modals in every engine. Use when a change edits Modal, Modal.Root, Modal.Overlay, Modal.Stack, createModalsStack, packages/core/src/modal-base.ts, packages/core/src/create-stacked-card.ts, packages/core/src/modal-stack.ts, packages/core/src/modal-stack-provider.tsx, formal/modal-stack, the playground's Modal stack section or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal modal stack

## The promise

The Modals inside one `Modal.Stack` form an ordered stack, each under its `stackId` or a name of its own. A Modal that opens goes on top, a Modal that is open again keeps its place, a close takes out the one Modal it names, and a close of all empties the stack. A Modal is as deep as the number of Modals over it. Only the top one is uncovered, and one deeper than `maxDepth` is hidden. A Modal that closes keeps the depth it had until its exit transition has run, so Modals that close together keep their place. The lowest open Modal draws the one overlay of the stack, and the top one gives the cards their size. One Escape closes the top Modal of the stack alone.

`formal/modal-stack/ModalStack.tla.ts` is the model of that behaviour, for three Modals and a `maxDepth` of 1. Its steps call the kernel in `packages/core/src/modal-stack.ts`, which `Modal.Stack` calls, so tla-ts checks the model's rules on the code that ships. `apps/playground/tests/modal-stack.model.e2e.ts` ties the model to the page: from each of the 16 states with no Modal leaving, it opens, closes and presses Escape in the playground's three stacked Modals, in every engine, and compares the open, the covered and the hidden dialogs and the one overlay drawn with the model.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/modal-stack.ts` | The pure kernel `Modal.Stack` calls for the order and the depth of its Modals, the ones that leave, the covered and hidden ones, the one that draws the overlay and the one that sizes the cards. |
| `packages/core/src/create-stacked-card.ts`: `createStackedCard`, `packages/core/src/modal-base.ts`: `createModalBase`, `packages/core/src/ModalOverlay.tsx`: `ModalOverlay`, `packages/core/src/ModalContent.tsx`: `ModalContent` | `Modal.Root`, and `Modal` through it, joins the nearest `Modal.Stack`. A covered content is `inert`, is drawn as a card under `data-behind` and is hidden under `data-hidden`, and so is every overlay but one. A covered Modal takes no Escape that `packages/core/src/modal-escape.ts` hands on. |
| `packages/core/src/modal-stack-provider.tsx`: `ModalStack`, `packages/core/src/modal-stack-context.ts`: `ModalStackContext`, `packages/core/src/create-modals-stack.ts`: `createModalsStack` | `Modal.Stack` derives its stack with `stackAfter` from the `opened` of its Modals and from whether each is still on the page, and gives the kernel's answers to its Modals through `ModalStackContext`. `createModalsStack` opens and closes the Modals it names. Only the page replay covers them. |
| `formal/modal-stack` | The model `ModalStack.tla.ts`, its chart setup `ModalStack.chart.ts` and its view `ModalStack.view.ts`. |
| `tests/formal-typescript-models.test.ts` | The check that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `apps/playground/src/sections/modal-stack-setups.ts`, `apps/playground/src/sections/ModalStackSection.tsx`, `apps/playground/tests/modal-stack.model.e2e.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every step of the graph from the empty stack, against the built playground. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-modal-stack
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/modal-stack/ModalStack.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A Modal is in the stack once, and the stack holds only the three Modals.
- A Modal that opens goes on top, and one that is open again keeps its place.
- A step never reorders the Modals it leaves in the stack.
- Only the top Modal is uncovered, and a lone Modal is never covered.
- One Escape closes the top Modal alone.
- A Modal deeper than `maxDepth` is hidden, and no other is.
- A Modal that leaves keeps its depth, and is in the stack no more once its exit has run or it opens again.
- The lowest open Modal draws the overlay and the top one sizes the cards. While the last Modals leave, both stay as they were.
- The overlay fades only for a Modal that is alone and for the last ones that leave.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three Modals stand for any number: each rule speaks of the top, the Modal under it and the rest.
- The Modals that leave end in the order they closed, as exits of one length do.
- The model holds one stack. Each stack of a page, and each Modal outside a stack, answers an Escape by itself, so the step of one stack says nothing of the others. The SDK tells one Modal of the Escape, and `packages/core/src/modal-escape.ts` asks the rest, which `packages/core/tests/modal-stack.browser.test.tsx` pins.
- The page's order of the stack is the app's own record of the order it opened the Modals in, so the replay finds which Modal an Escape closed from the dialogs that stay open.

## What this does not check

- The Modal's own look, focus and light dismiss, which `verify-modal-protocol`, `verify-visual-spec` and `verify-component-spec` check.
- The size and the place of the cards, the focus, the scroll and a Modal that opens again while it leaves, which `packages/core/tests/modal-stack-cards.browser.test.tsx` checks. The page replay waits for each exit to end.
