---
name: verify-formal-press-drag
description: Model-checks with tla-ts, on models in TypeScript that call the kernels in packages/primitives/src/internal-long-press-decisions.ts, internal-drag-decisions.ts, internal-hold-repeat-decisions.ts and internal-floating-window-decisions.ts, which callbacks createLongPress calls as a mouse and a finger press, move, wait and let go, what createDrag tells its handler of a gesture with a threshold, an axis and taps, when createHoldRepeat runs its callback again as a hold starts, waits and stops, also inside that callback, and where createFloatingWindow keeps a window as the user drags it or presses an arrow key, code moves it and its size, its viewport or its constraint changes, and replays every step of each model's state graph against the primitives themselves in the browser project. Use when a change edits createLongPress, createDrag, createFloatingWindow, createHoldRepeat, createHoldRepeatHandlers, one of those kernels, formal/press-drag, packages/primitives/spec/gestures.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal press and drag

## The promise

`createLongPress` tells one press at a time: `onStart` at its start, the handler once if it lasts, and `onFinish` or `onCancel` at its end, never both. The input that started a press always ends it. `createDrag` follows one pointer from its press to its end, tells `first` once and `last` once, stays on its axis, and says nothing of a press under the threshold unless taps are asked for. `createFloatingWindow` keeps a constrained window inside the viewport whatever moves it or changes its room, shows its left and top edges when it is larger, moves it along its axis alone by the pointer and the arrow keys unless the other axis has to come inside, starts and ends each drag once, and tells each move. `createHoldRepeat` runs its callback at the start of a hold, once more after `delay` and then every `interval`, waits for one run at a time, and tells each hold that `stop` ends its stop, also when the callback itself stops the hold or starts another, and runs nothing once `onStart` has stopped it.

`formal/press-drag` holds the four models of that behaviour. Their steps call the kernels, through which the primitives decide each step, so tla-ts checks the models' rules on the code that ships. The browser tests of the four primitives tie the models to the primitives: they take every step from every state, with events on a real page, or for `createHoldRepeat` with its `start` and `stop`, and compare the calls and the values.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-long-press-decisions.ts`: `longPressAfter`, `movedTooFar` | The pure kernel that decides the phase of a press and the callback of each event. |
| `packages/primitives/src/internal-drag-decisions.ts`: `dragAfter` | The pure kernel that decides the gesture and what the handler is told. |
| `packages/primitives/src/internal-floating-window-decisions.ts`: `keptInRoom`, `positionAsked`, `movedTo`, `askedByKey` | The pure kernel that decides where the window goes. |
| `packages/primitives/src/internal-hold-repeat-decisions.ts`: `holdAfter`, `notHeld` | The pure kernel that decides what a hold calls and which wait comes next. |
| `packages/primitives/src/internal-hold-repeat.ts`: `createHeldRepeat`, `packages/primitives/src/create-hold-repeat.ts`: `createHoldRepeat`, `packages/primitives/src/create-long-press.ts`: `createLongPress`, `packages/primitives/src/create-drag.ts`: `createDrag`, `packages/primitives/src/create-floating-window.ts`: `createFloatingWindow` | The primitives that step the kernels, which the browser replays drive. |
| `formal/press-drag` | The models `LongPress.tla.ts`, `Drag.tla.ts`, `FloatingWindow.tla.ts` and `HoldRepeat.tla.ts` with their chart setups and views. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/create-long-press.browser.test.ts`, `packages/primitives/tests/create-drag.browser.test.ts`, `packages/primitives/tests/create-floating-window.browser.test.ts`, `packages/primitives/tests/create-hold-repeat.browser.test.ts`, `packages/primitives/spec/gestures.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replays of every step of the graphs, from each setup. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-press-drag
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/press-drag/Drag.tla.ts` too, with the model that calls the kernel. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The handler of a long press runs only when a press reaches its threshold, once for each press.
- A press ends with `onFinish` after the handler ran and with `onCancel` before, also when `events` changed in the middle of it.
- A drag that is active is told its end, but for a `cancel` that the page called, which is told nothing.
- An axis that is locked stays locked until the gesture ends.
- A constrained window is always inside the viewport, its offset from each edge, or that offset from the left and top edges when it is larger.
- Every step that changes its place is told, and a change of its size, its viewport or its constraint is told only then.
- A press during a drag of a window changes nothing. The drag ends once: when the pointer goes up, when `enabled` turns false, or when another element takes the window's place.
- A pointer moves a window only in a drag. An arrow key moves it in or out of a drag, while `enabled` is not `false`, and along `axis` alone.
- Only a hold waits, for the delay after its first run and for the interval after each other one, and nothing runs without a hold.
- A change of `delay` or `interval` runs nothing and leaves the wait that is going on as it is.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The replays send events that the page makes, so their order is the model's. The first test of each browser file uses the browser's own input, but for `createHoldRepeat`, whose first test uses its own timers.
- The long press and hold repeat replays hold `setTimeout`, and the window replay gives the viewport's size, its `resize` event and the reports of a `ResizeObserver` itself.

## What this does not check

- Time. The threshold of a long press, the speed of a drag and the 100 milliseconds a speed lasts are held by the entries of `packages/primitives/spec/createLongPress.ts` and `createDrag.ts`.
- The `delta`, `direction` and `velocity` of a drag's report, and the position `onPositionChange` gets, which the entries of the specs hold.
- A `setPosition` before a floating window has its first place, where the model starts, which the browser test of `createFloatingWindow` holds.
- A threshold for each axis, `axisThreshold` and `tapThreshold` of other sizes, the handle selectors, and Shift with an arrow key, which the entries of the specs hold.
- A ref that moves and an element that leaves the page in the middle of a press, but for a floating window whose element another replaces, and a widget that stops an event, which the contracts and tests of `verify-primitives` hold.
- `createHoldRepeatHandlers`, so which input starts and stops a hold on an element, an `interval` that depends on the count or stops the hold, an `onStart` that starts another hold, a callback that throws and an owner that goes, which the entries of `packages/primitives/spec/createHoldRepeat.ts` and `createHoldRepeatHandlers.ts` hold.
