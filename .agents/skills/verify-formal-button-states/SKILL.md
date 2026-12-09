---
name: verify-formal-button-states
description: Model-checks the loading, disabled, data-disabled, focus and click states of Button with tla-ts, replays every transition of the model's state graph against the JavaScript kernel in packages/core/src/button-states.ts, and checks that Button's runtime uses that kernel. Use when a change edits Button, packages/core/src/button-states.ts, formal/button-states, tests/button-states.model.test.ts, or tla-ts.
---

# Verify formal button states

Model-checks `formal/button-states/button-states.model.ts` with `tla-ts` and replays every transition of its checked state graph against the JavaScript kernel in `packages/core/src/button-states.ts`.

## Covered code

| Source | What this skill checks |
| --- | --- |
| `packages/core/src/button-states.ts`: `nextLoadingPhase`, `isLoaderMounted`, `buttonFocusAttributes`, `decideButtonClick` | The pure kernel in tla-ts's TypeScript subset that `Button` calls for its loading phase transitions, focus/disabled attributes and click gating. |
| `formal/button-states` | The `button-states` tla-ts model (`button-states.model.ts`), its chart view (`button-states.view.ts`) and its chart setup (`button-states.chart.ts`). |
| `tests/button-states.model.test.ts` | Replays every transition of the checked state graph against the JavaScript kernel and fails on any disagreement. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-button-states
```

## What holds

- `disabled` never calls `onClick` and never holds focus (`Button 24`).
- `data-disabled` keeps taking focus when `disabled` is false (`Button 25`).
- `loading` keeps taking focus, carries `aria-disabled="true"` and `aria-busy="true"`, and never calls `onClick` (`Button 26`).
- `onFocus` and `onBlur` fire once per focus/blur transition (`Button 27`).
- The loader mounts on `loading=true` and unmounts after the leaving transition ends (`Button 10`).

## Assumptions

- `tla-ts` and `solid-js` at the versions the catalog in `pnpm-workspace.yaml` pins.

## What this does not check

- Visual styling and layout of `Button`, which `verify-visual-spec` and `verify-component-spec` check.
