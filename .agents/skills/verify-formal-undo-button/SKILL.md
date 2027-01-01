---
name: verify-formal-undo-button
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/animated/src/internal-undo-decisions.ts, what a press on an UndoButton does and when its time runs as the user presses, the pointer and the focus come and go, the page is hidden, the app disables the button and it leaves the page, with and without once and an end, and replays every step of the model's state graph against the built UndoButton in the browser project. Use when a change edits UndoButton, packages/animated/src/internal-undo.ts, packages/animated/src/internal-undo-decisions.ts, formal/undo-button, packages/animated/tests/undo-button-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal undo button

## The promise

Every `onAct` is followed by exactly one `onUndo` or `onSettle`, whatever happens to the button. The time runs from the press that acts. It stands still while the page is hidden, and while the pointer or the focus comes to the button after the press. A press that comes just after another changes nothing, so a double click does not take its own action back.

When this breaks, an app that puts off the real work loses it or does it twice, or a user sees the undo go away while they reach for it.

`formal/undo-button/UndoButton.tla.ts` is the model of that behaviour. It calls the kernel in `packages/animated/src/internal-undo-decisions.ts`, through which the button decides each step, so tla-ts checks the model's rules on the code that ships. `packages/animated/tests/undo-button-model.browser.test.tsx` takes every step from every state on a built button, with a clock moved by hand, and reads its phase, whether its ring runs and the calls it made.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/animated/src/internal-undo-decisions.ts`: `pressed`, `settled`, `rested`, `holding`, `letGo`, `timeRuns`, `isSpent` | The pure kernel that says what each event does. |
| `packages/animated/src/internal-undo.ts`: `createUndo` | It holds the state, the countdown and the time of the last press, and makes the calls. Only the browser replay covers it. |
| `packages/animated/src/UndoButton.tsx` | It hears the events and shows the phase. Only the browser replay covers it. |
| `formal/undo-button` | The model `UndoButton.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/animated/tests/undo-button-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 4 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-undo-button
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/undo-button/UndoButton.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The user cannot press a button on a hidden page.
- `createCountdown` ends once its time has run, which `verify-formal-countdown` checks.

## What this does not check

- The seconds shown, a changed `undoDuration`, one of 0 or less, a computer that slept and a held Enter key, which `packages/animated/tests/undo-button.browser.test.tsx` holds.
- The look, the names and the parts, which `verify-component-spec` and `verify-visual-spec` hold.
