---
name: verify-formal-app-shell-resize
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/app-shell-resize-states.ts, the size of a section of AppShell and which of onResize, onResizeEnd and onCollapseChange createAppShellResize calls, as its handle is pressed, dragged, released and cancelled, or leaves the page, keys move it, another handle is dragged meanwhile and the app sets or resets the size, and replays every step of the model's state graph against the built AppShell in the browser project. Use when a change edits createAppShellResize, packages/core/src/create-app-shell-resize.ts, packages/core/src/app-shell-handle.tsx, packages/core/src/app-shell-resize-states.ts, formal/app-shell-resize, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal app shell resize

## The promise

A drag of a section's handle calls `onResize` with each size, held between `min` and `max`, and `onResizeEnd` once, at the release. It calls `onCollapseChange` each time the pointer crosses `collapseThreshold`. A cancelled drag gives the size back and takes back a collapse it told. A drag whose handle leaves the page gives the size back and tells nothing. A key does what a whole drag does at once. One handle is dragged at a time.

`formal/app-shell-resize/AppShellResize.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/app-shell-resize-states.ts`, through which the controller decides what to call, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/app-shell-resize-model.browser.test.tsx` ties the model to the built component: it takes every step from every state, and compares the calls, the width of the navbar and whether its handle is dragged.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/app-shell-resize-states.ts`: `afterSignal`, `sizeHeld` | The pure kernel that decides the size and the calls of each step. |
| `packages/core/src/create-app-shell-resize.ts`: `createAppShellResize` | The controller that steps the kernel, which the browser replay drives. |
| `packages/core/src/app-shell-handle.tsx`: `createSectionHandle` | The handle that turns presses, moves and keys into steps, which the browser replay drives. |
| `formal/app-shell-resize` | The model `AppShellResize.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/app-shell-resize-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 6 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-app-shell-resize
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/app-shell-resize/AppShellResize.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A press tells nothing.
- Each size a drag tells is between `min` and `max`.
- Each crossing of `collapseThreshold` is told, by a drag and by a key.
- A release keeps and tells the last size of the drag.
- A cancel gives the size back and ends nothing.
- A drag whose handle leaves the page gives the size back and tells nothing.
- While one handle is dragged, another handle and the keys do nothing.
- A size the app sets is kept and told to nobody, and a reset forgets `initialSizes` too.
- Every drag ends, as long as the pointer is released.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A size is one of three, and `min`, `max` and the size the section was given are fixed. The component spec holds the other sizes, the units and the four sections.

## What this does not check

- The side a pointer or an arrow key grows, right to left included, which `packages/core/spec/createAppShellResize.ts` holds.
- The ways a handle leaves the page during a drag, and a controller that is replaced during one, which `packages/core/tests/app-shell.browser.test.tsx` holds.
- A callback that changes the controller while it runs.
