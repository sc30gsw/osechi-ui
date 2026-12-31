---
name: verify-formal-select
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/select-states.ts, what one Select shows, holds and tells as its user types, presses, chooses, clears, presses Escape and leaves it, the browser fills it in, its app takes, refuses or writes the value and its options arrive late, and replays every step of the model's state graph against the built Select in the browser project. Use when a change edits Select, createSelect, packages/core/src/select-states.ts, packages/core/src/option-field.tsx, packages/core/src/field-edit.ts, formal/select, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal select

## The promise

The field of a `Select` shows the text its user types, or else the label of the value. A choice, a value filled in by the browser, a press on the clear button and leaving the field each drop the typed text, whether the app takes the value or not. Another value drops it too, and options that arrive late leave it. `onSearchChange` hears each change of the text, so an app that keeps what it hears always has the text that shows.

`formal/select/Select.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/select-states.ts`, which `Select` and `createSelect` call too, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/select-model.browser.test.tsx` ties the model to the built `Select`: it takes every step from every state in the browser, and compares the text, the value the form sends, the text the app was told and whether the list is open.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/select-states.ts` | The pure kernel: the text that shows, the text to tell, the value a choice leaves and the answer to an edit. |
| `packages/core/src/create-select.ts`: `createSelect` | The store that holds the value and the typed text, which the browser replay drives through `Select`. |
| `packages/core/src/Select.tsx`: `Select`, `packages/core/src/option-field.tsx`: `createOptionField`, `packages/core/src/field-edit.ts`: `editOf` | How a press, a key, an edit and a blur become steps, and which edit counts as filled in. |
| `formal/select` | The model `Select.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 192 states and 1,296 steps. |
| `packages/core/tests/select-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 16 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-select
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/select/Select.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- The app is told the text that the field shows, after every step.
- The field shows the typed text, or else the label of the value, or nothing while no option has the value.
- Only a searchable field that is not read-only holds typed text.
- A read-only field stays shut, and only the app changes its value.
- The chosen option chosen again leaves nothing chosen with `allowDeselect`, and stays without it.
- An app that refuses a choice keeps its value, and its label comes back.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- One typed text that both labels contain stands for every text.

## What this does not check

- Which option the arrow keys select, which `verify-formal-combobox` checks.
- `searchValue` and `dropdownOpened` that the app holds, `autoSelectOnBlur` and `openOnFocus`. `packages/core/tests/select.browser.test.tsx` and the component spec hold them.
