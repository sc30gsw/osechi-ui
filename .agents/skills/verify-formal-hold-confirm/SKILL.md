---
name: verify-formal-hold-confirm
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/animated/src/internal-action-states.ts and packages/animated/src/internal-hold-confirm-states.ts, when one HoldConfirm runs its action and what it shows as it is pressed, held, let go, cancelled and clicked, as time passes, as the promises of two runs land or are refused in any order and as its app takes the status, and replays every step of the model's state graph against the built HoldConfirm in the browser project. Use when a change edits HoldConfirm, packages/animated/src/HoldConfirm.tsx, packages/animated/src/internal-action.ts, packages/animated/src/internal-action-states.ts, packages/animated/src/internal-hold-confirm-states.ts, formal/hold-confirm, packages/core/tests/hold-confirm-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts, or the UI SDK's version.
---

# Verify formal hold confirm

## The promise

A `HoldConfirm` runs its action once for each full hold, or for a second press that comes after the time of a double press and before the button has stopped asking. A short press, a double press and a press that is let go early or cancelled run nothing. While the action runs or is done, no press counts. A failure stays until the next try. Only the promise of the latest run changes what the button shows, and a run that the app has taken over changes nothing.

When this breaks, a slip of the finger deletes something, one press deletes twice, or a late answer to an old try says that the new one is done.

`formal/hold-confirm/HoldConfirm.tla.ts` is the model of that behaviour: the status, the run, whether a short press has asked for a second one, whether the button is held, and the promise of each of two runs. Its steps call the two kernels, through which `HoldConfirm` decides what a press and a promise do, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/hold-confirm-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `HoldConfirm` with a clock moved by hand, and reads `data-status`, `data-holding`, `data-held`, whether the hint shows, and how often `onConfirm` ran.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/animated/src/internal-action-states.ts`: `takesAPress`, `actionAfter` | The pure kernel of an action: when a press starts it, and which promise ends it. |
| `packages/animated/src/internal-hold-confirm-states.ts`: `shortPressOn` | The pure kernel that decides whether a short press asks for a second one, confirms or does nothing. |
| `packages/animated/src/internal-action.ts`: `createAction` | It runs the action, keeps its promise and ends `done`. Only the browser replay covers it. |
| `packages/animated/src/HoldConfirm.tsx`: `HoldConfirm` | It gives the kernels the presses, keeps how long a short press waits, and shows what they say. Only the browser replay covers it. |
| `packages/animated/src/internal-hold.ts`: `bindHoldWithinTheElement` | It starts the hold and ends it where the pointer leaves the button. Only the browser replay covers it. |
| `formal/hold-confirm` | The model `HoldConfirm.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/hold-confirm-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-hold-confirm
```

When a kernel or the model changes, run `node scripts/check-model-guards.ts formal/hold-confirm/HoldConfirm.tla.ts` too. It breaks the kernels in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the steps to take on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two runs are enough: a third one meets the promise of an earlier run as the second does.
- The app does not disable the button during a press.

## What this does not check

- How the UI SDK tells a hold from a move, a scroll or a lost focus. The `HoldConfirm` entries of `verify-component-spec` drive Escape, a lost focus, a pointer that drifts across the button and one that leaves it.
- A press by a real pointer or key: the browser replay sends events by script. The drive `apps/playground/tests/hold-confirm.e2e.ts` presses with both.
- What is left from the steps that led to a state. The replay takes the shortest way to each state, and a step that changes nothing in the model is no step of the graph. So the `HoldConfirm` entries of `verify-component-spec` check that a hold cannot begin while the action runs, and that a second press which confirms leaves nothing armed.
- An app that takes the status from a button that waits for a second press, and gives it back in time. The button then still waits.
- A key that the browser repeats while it is down. `apps/playground/tests/hold-confirm.e2e.ts` holds Enter over the end of `done`.
- The 300 ms that `pending` shows at least. The replay lets them pass after each run begins, and a `HoldConfirm` entry of `verify-component-spec` measures them.
- What is read out, and how the fill looks, which the `HoldConfirm` entries of `verify-component-spec` check.
