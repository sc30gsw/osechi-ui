---
name: verify-formal-button-states
description: Model-checks the loading, disabled, data-disabled, focus and click states of Button and IconButton with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/button-states.ts, which both call. Use when a change edits Button, IconButton, packages/core/src/button-loading.tsx, packages/core/src/button-states.ts, formal/button-states.
---

# Verify formal button states

## The promise

A Button or an IconButton never calls `onClick` while it is disabled or loading, takes focus unless it is disabled, shows its loading state to assistive technology, and keeps its loader mounted until the leaving transition ends.

`formal/button-states/ButtonStates.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/button-states.ts`, which `Button` and `IconButton` call, so tla-ts checks the model's rules on the code that ships.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/button-states.ts`: `nextLoadingPhase`, `isLoaderMounted`, `buttonFocusAttributes`, `decideButtonClick` | The pure kernel that `Button` and `IconButton` call for their loading phase, their attributes and their click gating. |
| `packages/core/src/Button.tsx`: `Button`, `packages/core/src/IconButton.tsx`: `IconButton`, `packages/core/src/button-loading.tsx`: `ButtonLoading`, and `packages/core/src/button-behaviour.ts`: `createLoadingButtonBehaviour`, `createButtonBehaviour` | `ButtonLoading` takes the loading phase and whether the loader is mounted from the kernel, `createLoadingButtonBehaviour` takes the focus attributes from it, and `createButtonBehaviour` takes from it whether a click on a `Button`, an `IconButton` or a `CloseButton` is handled. No check of this skill renders them: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/button-states` | The model `ButtonStates.tla.ts`, its chart setup `ButtonStates.chart.ts` and its view `ButtonStates.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-button-states
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/button-states/ButtonStates.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- `disabled` never calls `onClick` and never holds focus (`Button 24`).
- `data-disabled` alone keeps taking focus (`Button 25`).
- `loading` keeps taking focus, carries `aria-disabled` and `aria-busy`, and never calls `onClick` (`Button 26`).
- `onFocus` and `onBlur` fire once per focus and blur transition (`Button 27`).
- A click is handled exactly when the Button is neither disabled nor loading, and prevented otherwise.
- The loader is mounted while `loading` is true and until its leaving transition ends.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A transition ends only while the loader is entering or leaving, and every one that starts ends. A `loading` flip reversed within two animation frames can skip the end, and the next change of `loading` brings the phase back in step.
- A Button is not given `disabled` while it has focus. Whether and how a browser moves focus off a Button that becomes disabled differs by engine, and the library leaves it to the browser, so the model leaves that step out.

## What this does not check

- That the page agrees with the model in each engine. `apps/playground/tests/button-states.e2e.ts` drives the page.
- Visual styling and layout, which `verify-visual-spec` and `verify-component-spec` check.
