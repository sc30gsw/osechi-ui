---
name: verify-formal-modal
description: Model-checks with TLC, on a hand-written TLA+ model, one Modal whose app holds opened and closes it from onClose, under every setting of closeOnEscape, closeOnClickOutside and keepMounted, with its exit transition, replays every step of the model's state graph against the kernel in packages/core/src/modal-states.ts that createModalBase calls and against the playground's Modal in every engine. Use when a change edits Modal, Modal.Root, Modal.CloseButton, packages/core/src/modal-base.ts, packages/core/src/modal-states.ts, formal/modal, tests/formal-differential.test.ts, tests/support/formal-successors.ts, the playground's Modal section or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal modal

## The promise

The app holds a Modal's `opened` and closes it from `onClose`. Escape asks to close the Modal while `closeOnEscape` is on, a press outside it while `closeOnClickOutside` is on, and the Close button always does; each of these calls `onClose`, so the app's record and the dialog agree. A press inside, or one that starts inside and is released outside, never closes it. A closing dialog stays shown until its exit transition ends, then leaves the page and calls `onExitTransitionEnd` once. With `keepMounted` the content, and what the user typed in it, stays while the Modal is closed; without it the content goes when the exit transition ends.

`formal/modal/Modal.tla` is the hand-written TLA+ specification of that behaviour for one Modal under the 8 settings of the three props. TLC checks every rule of `Modal.cfg` over 44 states, among them that a closing dialog always finishes closing. The model restates the kernel in `packages/core/src/modal-states.ts`, which `createModalBase` asks whether a close the dialog behaviour asks for calls `onClose`, and whether the content stays mounted. `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `apps/playground/tests/modal.model.e2e.ts` ties the model to the page: from each of the 28 states the playground's Modal reaches once an exit transition has ended, it takes every step of the model in every engine, compares the dialog, the app's record, the switches and the Name field with the model, and counts the times the Modal finished closing.

`verify-formal-modal-stack` checks the order of several Modals in a `Modal.Stack` and which one Escape closes; this skill checks one Modal and its own props. `verify-modal-protocol` runs generated sequences against the playground's Modal with its props as the playground sets them, and keeps what the dialog does to the page behind it.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/modal-states.ts`: `callsOnClose`, `mountsContent` | The pure kernel `createModalBase` calls: a close the dialog behaviour asks for calls `onClose` unless it is Escape with `closeOnEscape` off, and the content is mounted while the Modal is kept or shown. |
| `packages/core/src/modal-base.ts`: `createModalBase` | It gives the dialog behaviour `opened` as `open`, with a close taken ahead of a load that holds it and an open only after that load, and `closeOnClickOutside` as `closeOnOutsidePress`, cancels each close the behaviour asks for and calls `onClose` when the kernel says so, mounts the content by the kernel, and calls `onExitTransitionEnd` when the behaviour finishes closing. |
| `packages/core/src/Modal.tsx`, `packages/core/src/ModalRoot.tsx`, `packages/core/src/ModalContent.tsx`, `packages/core/src/ModalCloseButton.tsx`, `packages/core/src/ModalOverlay.tsx` | `Modal` passes its props to `Modal.Root`, renders its children in the content, and renders a Close button bound to the dialog behaviour's close slot; `Modal.Overlay` is the backdrop a press outside lands on. |
| `formal/modal` | The model `Modal.tla` with its `.cfg`, its chart setup `Modal.chart.ts` and its view `Modal.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 44. |
| `apps/playground/src/sections/ModalSection.tsx`, `apps/playground/tests/modal.model.e2e.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every step of the graph from the playground's start, against the built playground. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-modal
```

It runs TLC, the differential replay, and the page replay, which builds the library and the playground first and takes about a minute and a half per installed engine. Add `--breaks` to run only the breaks in `checks.ts`.

## What holds

- The dialog is open exactly while the app's `opened` is true.
- Escape closes the Modal exactly while `closeOnEscape` is on, and a press outside exactly while `closeOnClickOutside` is on. The Close button always closes it. Every close calls `onClose`. The state rule `aModalClosesWhereverItIsAllowedTo` says a close step exists exactly where closing is allowed, so a model whose Escape or Close button changes nothing fails TLC.
- A press inside the dialog, and a press that starts inside and is released outside, change nothing.
- The text typed in the Name field comes only from typing and goes only when the content unmounts, so a closed Modal holds text only while `keepMounted` is on.
- A closing dialog always finishes closing, and the page hears `onExitTransitionEnd` once for each close.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The app sets `opened` to false in `onClose` and opens the Modal from a button, as the playground does.
- The app switches the three props only while the Modal is closed. The playground's switches are on the page behind the dialog, which an open Modal makes inert.
- The exit transition's end is the model's one internal step. The page replay acts only once it has ended and counts it through `onExitTransitionEnd`.
- The kernel decides `onClose` only for the closes the dialog behaviour asks for. The UI SDK decides which press is outside, and asks nothing for a press outside while `closeOnOutsidePress` is false, so `tests/support/formal-successors.ts` restates those steps and a press inside by hand, and only the page replay ties them to the code.

## What this does not check

- Focus: `trapFocus`, `returnFocus`, where focus goes, and what the page behind can take. `verify-modal-protocol` checks the page behind, and `verify-formal-focus` owns the focus trap and the return of focus.
- A Modal that opens again, or takes a key or a press, while its exit transition runs. The page replay acts only on settled states.
- An app that changes `opened` on its own or ignores `onClose`.
- An `opened` that a load holds. `packages/core/tests/modal.browser.test.tsx` and `modal-stack.browser.test.tsx` pin that the Modal closes ahead of the load, and stays closed until the load ends when it opens, also when its content has a `<Loading>` of its own.
- `withCloseButton`, `withOverlay`, `lockScroll`, `keepMountedMode`, and the look and timing of the transitions, which the `modal-motion-on-presence` tests pin.
- Several Modals, which `verify-formal-modal-stack` checks.

## Reading a failure

- **TLC reports a violated invariant or property.** Read it with the pstack `/statechart` skill, as the Statechart step of `open-pull-request` runs it on `formal/modal/Modal.tla`. It gives the shortest path to the broken rule in the view's words. Replay that path in the playground's Modal section, one step per action. If every step happens there, it is a bug in the code: report it with the path. If a step cannot happen, the model is wrong.
- **The differential replay lists disagreements.** Each names a state and an action, and the step the model takes and the one the kernel gives. A change to the kernel that the model does not take, or the other way round, is the cause.
- **A step of the page replay fails.** Its name gives the state, the act and the state the model expects, such as `with the Modal open, ..., press Escape: with the Modal open, ...`. A wrong count of closings means an exit transition that did not end, or ended twice.

## When the change is intended

Change the model, its successors in `tests/support/formal-successors.ts`, the page replay and the pinned counts together, then rerun `node scripts/run-skill-checks.ts verify-formal-modal`.
