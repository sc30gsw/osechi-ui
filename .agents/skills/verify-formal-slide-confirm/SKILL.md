---
name: verify-formal-slide-confirm
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/animated/src/internal-slide-states.ts, packages/animated/src/internal-arm-states.ts and packages/animated/src/internal-action-states.ts, when one SlideConfirm runs its action and what it shows as its handle is pressed, slid, let go, taken away and clicked, as time passes, and as the promises of two runs land or are refused in any order, and replays every step of the model's state graph against the built SlideConfirm in the browser project. Use when a change edits SlideConfirm, packages/animated/src/SlideConfirm.tsx, packages/animated/src/internal-slide-states.ts, packages/animated/src/internal-slide-progress.ts, packages/animated/src/internal-arm.ts, packages/animated/src/internal-arm-states.ts, packages/animated/src/internal-action.ts, packages/animated/src/internal-action-states.ts, packages/animated/src/internal-action-words.ts, createSideDrag, formal/slide-confirm, packages/core/tests/slide-confirm-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal slide confirm

## The promise

A `SlideConfirm` runs its action once for each time its handle is let go at the end of the track, or for a second press that comes after the time of a double press and before the button has stopped asking. A handle that is let go on the way, taken away by the browser or given up with Escape goes back and runs nothing, and the click that the browser sends after a slide counts for nothing. A press that no pointer makes counts, even when the slide before it sent no click. While the action runs or is done, the handle does not slide and no press counts.

When this breaks, a slip of the finger pays, one slide pays twice, or a slide that stops early asks for a press that nobody meant.

`formal/slide-confirm/SlideConfirm.tla.ts` is the model of that behaviour: the status, the run, whether a short press has asked for a second one, what the pointer does with the handle, where the handle is, and the promise of each of two runs. Its steps call the three kernels, through which `SlideConfirm` decides what a pointer, a press and a promise do, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/slide-confirm-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `SlideConfirm` with a clock moved by hand, and reads `data-status`, `data-sliding`, whether the hint shows, and how often `onConfirm` ran.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/animated/src/internal-slide-states.ts`: `slideAfter`, `pressSlopInPixels` | The pure kernel of a slide: when a press becomes a slide, and when a slide confirms. |
| `packages/animated/src/internal-arm-states.ts`, `packages/animated/src/internal-action-states.ts` | The kernels of the second press and of the action. `verify-formal-hold-confirm` breaks them. |
| `packages/animated/src/SlideConfirm.tsx`: `SlideConfirm` | It tells the kernel what the pointer does, moves the handle and shows what the kernels say. Only the browser replay covers it. |
| `packages/animated/src/internal-arm.ts`, `packages/animated/src/internal-action.ts`, `packages/animated/src/internal-action-words.ts` | The clock of the second press, the run of the action, and the text that shows. `HoldConfirm` uses them too. Only the browser replay covers them here. |
| `packages/animated/src/internal-slide-progress.ts`: `slideProgress`, `packages/core/src/create-side-drag.ts` | How far the pointer has taken the handle. The replay slides from left to right only. |
| `formal/slide-confirm` | The model `SlideConfirm.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/slide-confirm-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-slide-confirm
```

When a kernel or the model changes, run `node scripts/check-model-guards.ts formal/slide-confirm/SlideConfirm.tla.ts` too. It breaks the kernels in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break of the browser replay names the steps to take on the page.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two runs are enough: a third one meets the promise of an earlier run as the second does.
- Three places of the handle are enough: its start, one on the way and its end.

## What this does not check

- `confirmThreshold`, a track that runs from right to left, and an app that takes the status. The `SlideConfirm` entries of `verify-component-spec` check them.
- A key that the browser repeats while it is down. `apps/playground/tests/slide-confirm.e2e.ts` holds Enter over the end of `done`.
- A press by a real pointer or key: the browser replay sends events by script. The drive `apps/playground/tests/slide-confirm.e2e.ts` slides and presses with both.
- A second finger that lands on the button itself in the middle of a slide. The model puts it beside the button.
- What is read out, and how the track looks, which the `SlideConfirm` entries of `verify-component-spec` and `verify-visual-spec` check.
