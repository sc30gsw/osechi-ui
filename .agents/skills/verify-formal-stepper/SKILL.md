---
name: verify-formal-stepper
description: Model-checks with TLC, on a hand-written TLA+ model, which step one Stepper shows as active and which content it shows, as its user presses a step, a control asks for the next, the previous, the first or the last step or to complete, its app takes, refuses or writes the step, and steps and Stepper.Completed come and go, and replays every step of the model's state graph against the kernel in packages/core/src/stepper-states.ts that Stepper calls and against the built Stepper in the browser. Use when a change edits Stepper, Stepper.Step, Stepper.Completed, createStepper, packages/core/src/Stepper.tsx, packages/core/src/StepperStep.tsx, packages/core/src/stepper-*.ts, packages/core/src/stepper-*.tsx, packages/core/src/create-stepper.ts, formal/stepper, tests/formal-stepper-differential.test.ts, tests/support/formal-stepper-successors.ts or packages/core/tests/stepper-model.browser.test.tsx.
---

# Verify formal stepper

## The promise

A press on a step makes it active where the `Stepper` holds its step; where the app holds it, only the app moves it. With `allowNextStepsSelect={false}` only completed steps take a press. `next` stops at `Stepper.Completed` where there is one and at the last step where there is none. Steps that come and go never move the active index. One content shows at most: that of the active step, or `Stepper.Completed` once the index is past the last step.

When this breaks, a user skips a step of a checkout that must be done in order, or lands on a page with no content.

`formal/stepper/Stepper.tla` is the hand-written TLA+ specification of that behaviour: who holds the step, whether later steps are open, the active index, how many steps there are, and whether there is a `Stepper.Completed`. TLC checks every rule of `Stepper.cfg`. `tests/formal-stepper-differential.test.ts` ties the model to the kernel: from each of the 160 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/stepper-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `Stepper` with a `createStepper`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/stepper-states.ts`: `indexAskedBy`, `stateOfStep`, `isStepSelectable`, `showsContent` | The pure kernel: the index each control asks for, the state of a step, whether it takes a press, and whose content shows. |
| `packages/core/src/create-stepper.ts`: `createStepper` | It holds the step or follows the app's, and the count of steps. Only the browser replay covers it. |
| `packages/core/src/stepper-steps.tsx`, `packages/core/src/StepperStep.tsx`, `packages/core/src/stepper-drawn-step.tsx` | They tell the controller the steps, and draw the state and the content. Only the browser replay covers them. |
| `formal/stepper` | The model `Stepper.tla` with its `.cfg`, its chart setup `Stepper.chart.ts` and its view `Stepper.view.ts`. |
| `tests/formal-stepper-differential.test.ts`, `tests/support/formal-stepper-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 160. |
| `packages/core/tests/stepper-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-stepper
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the last steps taken: take them by hand before you call the model wrong.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Up to three steps, which are added and removed at the end, and an active index from 0 to 4.
- One request in a tick. The `Stepper` entries of `verify-component-spec` check several.

## What this does not check

- Steps inserted before the active one or moved, and the content that is created and removed, which `packages/core/tests/stepper.browser.test.tsx` checks.
- `step`, `state`, `allowStepClick` and `allowStepSelect` of one step, which the `Stepper` entries of `verify-component-spec` check.
- A press while the step loads, which `packages/core/tests/shown-value.browser.test.tsx` checks.
