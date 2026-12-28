---
name: verify-formal-transition-stop
description: Model-checks with TLC, on a hand-written TLA+ model, the page's transitions while a component changes the colour scheme through createColorScheme, with keepTransitions on or off and the component on the page or gone, replays every step of the model's state graph against the kernel in packages/core/src/transition-stop.ts that createColorScheme calls and against the playground's probe in every engine. Use when a change edits createColorScheme, keepTransitions, packages/core/src/transition-stop.ts, packages/core/src/transition-stopper.ts, the transition stop style OsechiProvider renders, formal/transition-stop, tests/formal-differential.test.ts, tests/support/formal-successors.ts, the playground's Scheme change fade section or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal transition stop

## The promise

A change of the colour scheme through the controls of `createColorScheme` turns the page's transitions off for the moment the browser takes to apply it, so a box does not fade from one scheme to the other. `keepTransitions`, given as a value or as a function read at each change, keeps the transitions on. A change on the server turns nothing off. A component that leaves the page lets go of what it holds, and a change through the controls of a component that has left turns nothing off.

`formal/transition-stop/TransitionStop.tla` is the hand-written TLA+ specification of that behaviour for one component: it is on the page or gone, `keepTransitions` is on or off, and the page's transitions are turned off or running. TLC checks every rule of `TransitionStop.cfg`, among them that a stop always ends. The model restates the kernel in `packages/core/src/transition-stop.ts`, which `createColorScheme` calls through `packages/core/src/transition-stopper.ts`. `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for a mount, a change, a change on the server, a settle and an unmount is the one the model takes. `apps/playground/tests/transition-stop.model.e2e.ts` ties the model to the page: from each of the 4 states a page shows, it changes the scheme, removes and adds the probe and switches `keepTransitions` in the playground's section, in every engine, and counts the times the page's transitions were turned off, once for each internal step of the model. The page has no server, so that replay leaves the server step out.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/transition-stop.ts`: `stopAfter` | The pure kernel `createColorScheme` calls, through `packages/core/src/transition-stopper.ts`, for when a component's change turns the page's transitions off and what turns them on. |
| `packages/core/src/transition-stopper.ts`: `createTransitionStopper`, `packages/core/src/color-scheme.ts`: `createColorScheme` | `createColorScheme` makes one stopper for its component, and each change through its controls that the scheme accepts calls the stopper's `change`, which steps the kernel with `serverChange` on the server and with `change` on the page. The stopper steps the kernel on mount, on each change with `keepTransitions` read once, untracked, on the settle two frames after the scheme is written, and on unmount, holds the page's transitions off while the kernel says they are stopped, and restarts the window when the scheme is written again while they are. Only the page replay covers it. |
| `packages/core/src/osechi-provider.tsx`: `OsechiProvider` | It renders the transition stop style whose rules the page replay counts through a `style` element with `data-osechi-rules="transition-stop"`. Only the page replay covers it. |
| `formal/transition-stop` | The model `TransitionStop.tla` with its `.cfg`, its chart setup `TransitionStop.chart.ts` and its view `TransitionStop.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 6. |
| `apps/playground/src/sections/scheme-fade-setups.ts`, `apps/playground/src/sections/SchemeFadeSection.tsx`, `apps/playground/tests/transition-stop.model.e2e.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every step of the graph from the start, against the built playground. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-transition-stop
```

## What holds

- A change turns the transitions off only for a component that is on the page with `keepTransitions` off.
- A change on the server leaves the stop as it was.
- Only a settle or an unmount turns them on again, and a component that left holds nothing.
- Every stop ends, under the browser applying the change.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- One component stands for any number: the provider turns the transitions off while any component holds a change, which `packages/core/tests/transition-stop.browser.test.tsx` pins for two.
- The settle is the model's one internal step. The page's window ends two frames after the browser applies the scheme, which `packages/core/tests/transition-stop.browser.test.tsx` pins; the model has no clock.

## What this does not check

- That the scheme itself is stored, followed or written to the right element, which `verify-color-scheme` checks.
- The nonce on the style, which `verify-run-time-styles` checks.
