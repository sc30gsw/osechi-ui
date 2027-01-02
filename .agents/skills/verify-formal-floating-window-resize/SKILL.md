---
name: verify-formal-floating-window-resize
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernels in packages/core/src/floating-window-resize-states.ts and packages/core/src/floating-window-size.ts, how wide a resize handle of FloatingWindow makes its window and which of onResizeStart, onSizeChange and onResizeEnd run, as the handle is pressed, moved and released, keys are pressed on it, the app gives other dimensions or none, and the handle leaves the page and comes back, and replays every step of the model's state graph against the built FloatingWindow in the browser project. Use when a change edits FloatingWindow, FloatingWindow.ResizeHandle, packages/core/src/floating-window-resize-states.ts, packages/core/src/floating-window-size.ts, formal/floating-window-resize, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal floating window resize

## The promise

A drag of a resize handle calls `onResizeStart` once at its start and `onResizeEnd` once at its end, however it ends. In between, each move calls `onSizeChange` with the width that the window shows, which stays inside the limits of that moment. A key calls `onSizeChange` alone. A window with nothing to resize calls nothing.

`formal/floating-window-resize/FloatingWindowResize.tla.ts` is the model of that behaviour. Its steps call the two kernels through which `FloatingWindow` decides, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/floating-window-resize-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, and compares the calls and whether the handle shows a resize.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/floating-window-resize-states.ts`: `afterResizeSignal` | The pure kernel of what a press, a move and an end do. |
| `packages/core/src/floating-window-size.ts`: `resizableSides`, `sizeAllowed`, `sizeByKey`, `withinLimits`, `limitsOf` | The pure kernel of the sides a handle changes, the limits and the keys. |
| `packages/core/src/FloatingWindowResizeHandle.tsx`: `FloatingWindowResizeHandle`, `packages/core/src/FloatingWindow.tsx`: `FloatingWindow` | The components that step the kernels, which the browser replay drives. |
| `formal/floating-window-resize` | The model `FloatingWindowResize.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/floating-window-resize-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-floating-window-resize
```

When a kernel or the model changes, run `node scripts/check-model-guards.ts formal/floating-window-resize/FloatingWindowResize.tla.ts` too. It breaks the kernels in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Each resize is told once at its start and once at its end, also when the handle leaves the page or the app takes the dimensions away.
- A resize goes on from the width the window had at the press, also when the limits change on the way.
- A width that is told is inside the limits and is the one shown.
- A move without a resize tells nothing.
- Each key gives its width, and only while the width can change.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model has the width alone, of three values. The height goes through the same functions, and `packages/core/spec/FloatingWindow.ts` holds both.

## What this does not check

- The drag of the window itself, which `verify-formal-press-drag` holds for `createFloatingWindow`.
- The room that the viewport leaves, which the component spec holds.
- A second pointer, which `verify-formal-press-drag` holds for `createDrag`.
