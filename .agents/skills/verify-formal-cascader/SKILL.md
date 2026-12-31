---
name: verify-formal-cascader
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/cascader-states.ts, which columns one open Cascader shows, which option is current and which path it holds as its user presses options, moves with the arrow keys, Home and End, presses Enter and opens it again, with changeOnSelect and allowDeselect on and off and an app that takes or refuses each choice, and replays every step of the model's state graph against the built Cascader in the browser project. Use when a change edits Cascader, packages/core/src/cascader-states.ts, packages/core/src/create-cascader.ts, packages/core/src/cascader-columns.tsx, packages/core/src/cascader-data.ts, packages/core/src/cascader-nodes.ts, packages/core/src/select-states.ts, formal/cascader, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal cascader

## The promise

A `Cascader` shows one column for each level of the path its user is on. The up and down arrows, Home and End move in the last column and pass over disabled options. An arrow towards the next column goes into it, and the other arrow goes back to the option that opened the column. A press or Enter on an option without a next column chooses its path. Opened again, the dropdown starts from the value.

`formal/cascader/Cascader.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/core/src/cascader-states.ts`, which `Cascader` calls too, so tla-ts checks the model's rules on the code that ships. `packages/core/tests/cascader-model.browser.test.tsx` ties the model to the built `Cascader`: it takes every step from every state in the browser, and compares the options of each column, the options on the path, the current option and the path the form sends.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/cascader-states.ts` | The pure kernel: the columns of a path, where a key moves it and what a choice answers. |
| `packages/core/src/cascader-nodes.ts` | How `data` becomes the nodes the kernel walks, and which of them a path names. |
| `packages/core/src/cascader-data.ts` | What an option and a path are, and what is read from one node. |
| `packages/core/src/select-states.ts`: `valueOnceSubmitted` | What a choice leaves chosen, with `allowDeselect` and without. |
| `packages/core/src/create-cascader.ts`: `createCascaderStore`, `packages/core/src/cascader-columns.tsx`, `packages/core/src/Cascader.tsx`: `Cascader` | How a press, a key and a choice become steps, and what the page shows of the path. |
| `formal/cascader` | The model `Cascader.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives, 176 states and 2,088 steps. |
| `packages/core/tests/cascader-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, from each of its 8 starts. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-cascader
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/cascader/Cascader.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- There is a column for each level of the path, and the path is always in the data.
- No step stops on a disabled option, and none is chosen, nor one below it.
- Only an option without a next column is chosen, unless `changeOnSelect` is on.
- Going back gives the option that opened the column.
- The chosen option chosen again leaves nothing chosen with `allowDeselect`, and stays without it.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three levels, with a disabled option in the first and in the second one, stand for every tree.

## What this does not check

- `closeOnSelect`, the arrows where the text goes from right to left, the search, the list of whole paths, `expandTrigger="hover"`, its safe area and `maxDisplayedLevels`. `packages/core/tests/cascader.browser.test.tsx` and the component spec hold them.
