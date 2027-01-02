---
name: verify-formal-listbox
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/listbox-states.ts, the values one Listbox with multiple holds as its app writes or takes them, its user presses an option or the keys for all options, a search hides options, and its limit, readOnly and disabled change, and replays every step of the model's state graph against the built Listbox in the browser. Use when a change edits Listbox, packages/core/src/Listbox.tsx, packages/core/src/listbox-options.tsx, packages/core/src/listbox-keys.ts, packages/core/src/listbox-states.ts, packages/core/src/create-held.ts, packages/core/src/asked-value.ts, formal/listbox or packages/core/tests/listbox-model.browser.test.tsx, or gives the kernel to another list of options.
---

# Verify formal listbox

## The promise

A `Listbox` with `multiple` holds a list of values, its app's while the app gives one and its own otherwise. A press adds the value of the option at the end or takes it out, and changes nothing else. A search hides options and never drops a chosen one. A full list takes no other value, also by the keys for all options, and still gives up one it has. A read-only or disabled list keeps its values.

When this breaks, people lose options they chose before they searched, or a form sends more values than the app allows.

`formal/listbox/Listbox.tla.ts` is the model of that behaviour: the list's own values, the app's, the rule in force, and which options the search shows. Its steps call the kernel in `packages/core/src/listbox-states.ts`. So tla-ts checks the model's rules on the code that ships. `packages/core/tests/listbox-model.browser.test.tsx` ties the model to the page: it takes every step from every state on a built `Listbox`, and reads which options it shows, chooses and disables, and the hidden input. The model has no step for a press on a read-only or disabled list, so the replay presses every option there before it reads the page.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/listbox-states.ts`: `isOverTheMost`, `valuesOnceAsked` | The pure kernel: which option a full list locks, and the values after the behaviour layer asks for some. It names no component, so another list can call it. |
| `packages/core/src/Listbox.tsx`: `Listbox` | It gives the kernel the values, the limit and the options on the page, and the behaviour layer what it may do. Only the browser replay covers it. |
| `packages/core/src/listbox-options.tsx`, `packages/core/src/listbox-keys.ts` | The options on the page, and the text that stands for each value. Only the browser replay covers them. |
| `packages/core/src/create-held.ts`, `packages/core/src/asked-value.ts` | They hold the values while the app gives none. Only the browser replay covers them. |
| `formal/listbox` | The model `Listbox.tla.ts`, its chart setup `Listbox.chart.ts` and its view `Listbox.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/listbox-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-listbox
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/listbox/Listbox.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

A break that tla-ts reports is a rule of the model. The chart marks a broken invariant alone: read the path of any other rule in the checker's output. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two options with a value each, a limit of one, and one rule in force at a time.
- The behaviour layer asks for the values the model's `press` and `pressAll` ask for. The browser replay holds it to that.

## What this does not check

- A list with no `multiple`, whose value is the one that the behaviour layer asks for, a range chosen with Shift, and where the keys move the focus. The `Listbox` entries of `verify-component-spec` check them.
- A press the app refuses, values that the data lacks, and a value of a number or a boolean, which the same entries check.
- A press while the app's update loads, which `packages/core/tests/shown-value.browser.test.tsx` checks.
- A limit and `readOnly` or `disabled` at once.
