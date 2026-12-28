---
name: verify-formal-button-states
description: Model-checks the loading, disabled, data-disabled, focus and click states of Button and IconButton with TLC on a hand-written TLA+ model, and replays every step of the model's state graph against the kernel in packages/core/src/button-states.ts that both call. Use when a change edits Button, IconButton, packages/core/src/button-loading.tsx, packages/core/src/button-states.ts, formal/button-states, tests/formal-differential.test.ts or tests/support/formal-successors.ts.
---

# Verify formal button states

## The promise

A Button or an IconButton never calls `onClick` while it is disabled or loading, takes focus unless it is disabled, shows its loading state to assistive technology, and keeps its loader mounted until the leaving transition ends.

`formal/button-states/ButtonStates.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `ButtonStates.cfg`. The model restates the kernel in `packages/core/src/button-states.ts`, which `Button` and `IconButton` call, and `tests/formal-differential.test.ts` ties the two: from every state TLC reaches, the steps the kernel gives are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/button-states.ts`: `nextLoadingPhase`, `isLoaderMounted`, `buttonFocusAttributes`, `decideButtonClick` | The pure kernel that `Button` and `IconButton` call for their loading phase, their attributes and their click gating. |
| `packages/core/src/Button.tsx`: `Button`, `packages/core/src/IconButton.tsx`: `IconButton`, `packages/core/src/button-loading.tsx`: `ButtonLoading`, and `packages/core/src/button-behaviour.ts`: `createLoadingButtonBehaviour`, `createButtonBehaviour` | `ButtonLoading` takes the loading phase and whether the loader is mounted from the kernel, `createLoadingButtonBehaviour` takes the focus attributes from it, and `createButtonBehaviour` takes from it whether a click on a `Button`, an `IconButton` or a `CloseButton` is handled. No check of this skill renders them: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/button-states` | The model `ButtonStates.tla` with its `.cfg`, its chart setup `ButtonStates.chart.ts` and its view `ButtonStates.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-button-states
```

## What holds

- `disabled` never calls `onClick` and never holds focus (`Button 24`).
- `data-disabled` alone keeps taking focus (`Button 25`).
- `loading` keeps taking focus, carries `aria-disabled` and `aria-busy`, and never calls `onClick` (`Button 26`).
- `onFocus` and `onBlur` fire once per focus and blur transition (`Button 27`).
- A click is handled exactly when the Button is neither disabled nor loading, and prevented otherwise.
- The loader is mounted while `loading` is true and until its leaving transition ends.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A transition ends only while the loader is entering or leaving, and every one that starts ends. A `loading` flip reversed within two animation frames can skip the end, and the next change of `loading` brings the phase back in step.
- A Button is not given `disabled` while it has focus. Whether and how a browser moves focus off a Button that becomes disabled differs by engine, and the library leaves it to the browser, so the model leaves that step out.

## What this does not check

- That the page agrees with the model in each engine. `apps/playground/tests/button-states.e2e.ts` drives the page.
- Visual styling and layout, which `verify-visual-spec` and `verify-component-spec` check.
