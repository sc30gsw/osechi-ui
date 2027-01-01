---
name: verify-formal-multi-select
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/multi-select-states.ts, which values one MultiSelect holds and in what order, what its field shows and whether it is open as its user types, presses options, takes values out by their pill or Backspace, moves pills by keys and by dragging, clears, presses Escape and leaves it, with maxValues and clearSearchOnChange on and off and an app that takes, refuses or writes the values, and replays every step of the model's state graph against the built MultiSelect in the browser project. Use when a change edits MultiSelect, createMultiSelect, packages/core/src/multi-select-states.ts, packages/core/src/create-pills-reorder.ts, packages/core/src/option-field.tsx, formal/multi-select, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal multi select

## The promise

A `MultiSelect` holds each value once. A press on an option takes its value out, or adds it at the end while there is room. Backspace in an empty field takes out the last value whose option is enabled. A pill that moves lands beside the one it is dropped on, and the others keep their order. An app that refuses a change keeps its values.

`formal/multi-select/MultiSelect.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/multi-select-states.ts`, which `MultiSelect` calls too, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/multi-select-model.browser.test.tsx` ties the model to the built `MultiSelect`: it takes every step from every state in the browser, and compares the pills, the values the form sends, the text, the text the app was told and whether the list is open.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/multi-select-states.ts` | The pure kernel: the values a press leaves, the value Backspace takes out, and the order once a pill moves. |
| `packages/core/src/create-multi-select.ts`: `createMultiSelect` | The store that holds the values and the text, which the browser replay drives through `MultiSelect`. |
| `packages/core/src/MultiSelect.tsx`: `MultiSelect`, `packages/core/src/create-pills-reorder.ts`: `createPillsReorder`, `packages/core/src/option-field.tsx`: `createOptionField` | How a press, a key, a drag, an edit and a blur become steps. |
| `formal/multi-select` | The model `MultiSelect.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 328 states and 5,104 steps. |
| `packages/core/tests/multi-select-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 16 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-multi-select
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/multi-select/MultiSelect.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- No value is held twice.
- A press takes a held value out, adds another while there is room, and is refused with `maxValues` held. The other values stay in their order.
- Backspace takes out the last value whose option is enabled, and nothing while the field has text.
- Alt with an arrow swaps a pill with the one before it. A dropped pill lands before or after the pill under it.
- A read-only field stays shut and empty, and only the app changes its values.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three options, one of them disabled, stand for every list, and one typed text that every label contains for every text.

## What this does not check

- Which option the arrow keys select, which `verify-formal-combobox` checks.
- `searchValue` and `dropdownOpened` that the app holds, and the move of the focus between the pills. `packages/core/tests/multi-select.browser.test.tsx` and the component spec hold them.
