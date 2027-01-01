---
name: verify-formal-toolbar
description: Model-checks with tla-ts, on a model in TypeScript, which toggle of a Toolbar Tab reaches and where the arrow keys, Home and End move focus, with and without a loop, for up to three toggles that come, go, are disabled and enabled, and replays every step of the model's state graph against the built Toolbar in the browser project. Use when a change edits Toolbar, Toolbar.Toggle, Toolbar.ToggleItem, packages/core/src/toolbar-toggle.ts, formal/toolbar, packages/core/tests/toolbar-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal toolbar

## The promise

The toggles of a `Toolbar` are one tab stop. The toggle with focus is the tab stop, and stays it after focus leaves. While that toggle is disabled the first one that takes a press stands in for it, and once it has gone it is forgotten. A key moves focus only to a toggle that takes a press.

`formal/toolbar/Toolbar.tla.ts` is the model of that behaviour, and tla-ts checks its rules. The behaviour comes from the `toolbar` primitive of UI SDK, so the model calls no code that ships. `packages/core/tests/toolbar-model.browser.test.tsx` ties the model to the built component.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/Toolbar.tsx` | The options it gives UI SDK. |
| `packages/core/src/toolbar-toggle.ts` | The tab stop, the disabled state and the handlers of each toggle. |
| `formal/toolbar` | The model `Toolbar.tla.ts`, its chart setup `Toolbar.chart.ts` and its view `Toolbar.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/toolbar-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step from every state. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-toolbar
```

## What holds

- A toolbar has one tab stop while any toggle takes a press, and none otherwise.
- The toggle with focus is the tab stop.
- Tab goes back to the toggle that had focus last while it takes a press, also after it was disabled and enabled.
- An arrow key, Home or End reaches no disabled toggle, and goes round only with `loop`.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- UI SDK moves the tab stop in a task of its own after toggles come or go. The replay reads the page once that task has run.

## What this does not check

- A toggle that is disabled or goes while it has focus: each browser takes the focus away in its own way.
- The value of a `Toolbar.ToggleGroup`: `verify-formal-group-values` checks the rules of `multiple`, and `packages/core/tests/toolbar.browser.test.tsx` holds those of `single`.
- A vertical toolbar, a toolbar from right to left, a disabled link that is given focus and the browser's own Tab key, which `packages/core/tests/toolbar.browser.test.tsx` holds.
