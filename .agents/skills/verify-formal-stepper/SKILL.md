---
name: verify-formal-stepper
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/stepper-states.ts, which step one Stepper shows as active and which content it shows, as its user presses a step, a control asks for the next, the previous, the first or the last step or to complete, its app takes, refuses or writes the step, and steps and Stepper.Completed come and go, and replays every step of the model's state graph against the built Stepper in the browser project. Use when a change edits Stepper, Stepper.Step, Stepper.Completed, createStepper, packages/core/src/Stepper.tsx, packages/core/src/StepperStep.tsx, packages/core/src/stepper-*.ts, packages/core/src/stepper-*.tsx, packages/core/src/create-stepper.ts, formal/stepper, packages/core/tests/stepper-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal stepper

## The promise

A press on a step makes it active where the `Stepper` holds its step; where the app holds it, only the app moves it. With `allowNextStepsSelect={false}` only completed steps take a press. `next` stops at `Stepper.Completed` where there is one and at the last step where there is none. Steps that come and go never move the active index. One content shows at most: that of the active step, or `Stepper.Completed` once the index is past the last step.

When this breaks, a user skips a step of a checkout that must be done in order, or lands on a page with no content.

`formal/stepper/Stepper.tla.ts` is the model of that behaviour: who holds the step, whether later steps are open, the active index, how many steps there are, and whether there is a `Stepper.Completed`. It calls the kernel in `packages/core/src/stepper-states.ts`, through which `Stepper` and `createStepper` decide what a press and a request do, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/stepper-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `Stepper` with a `createStepper`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/stepper-states.ts`: `indexAskedBy`, `stateOfStep`, `isStepSelectable`, `showsContent` | The pure kernel: the index each control asks for, the state of a step, whether it takes a press, and whose content shows. |
| `packages/core/src/create-stepper.ts`: `createStepper` | It holds the step or follows the app's, and the count of steps. Only the browser replay covers it. |
| `packages/core/src/stepper-steps.tsx`, `packages/core/src/StepperStep.tsx`, `packages/core/src/stepper-drawn-step.tsx` | They tell the controller the steps, and draw the state and the content. Only the browser replay covers them. |
| `formal/stepper` | The model `Stepper.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/stepper-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-stepper
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/stepper/Stepper.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the last steps taken: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Up to three steps, which are added and removed at the end, and an active index from 0 to 4.
- One request in a tick. The `Stepper` entries of `verify-component-spec` check several.

## What this does not check

- Steps inserted before the active one or moved, and the content that is created and removed, which `packages/core/tests/stepper.browser.test.tsx` checks.
- `step`, `state`, `allowStepClick` and `allowStepSelect` of one step, which the `Stepper` entries of `verify-component-spec` check.
- A press while the step loads, which `packages/core/tests/shown-value.browser.test.tsx` checks.
