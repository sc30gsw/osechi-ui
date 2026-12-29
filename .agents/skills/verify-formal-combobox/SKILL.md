---
name: verify-formal-combobox
description: Model-checks with TLC, on a hand-written TLA+ model, whether one Combobox is open and which option it selects, marks, names on its target and clicks as the arrow keys, Home, End, Enter, Space and Escape are pressed on its target, the app toggles it, selects the first or the last option, resets the selection and asks for an update of the index, on a field or a button, with and without a loop, over no options or three of which any may be disabled, replays every step of the model's state graph against the kernel in packages/core/src/combobox-states.ts that createCombobox and createComboboxTargetProps call, and against the built Combobox in the browser project. Use when a change edits Combobox or one of its parts, createCombobox, createComboboxTargetProps, createVirtualizedCombobox, packages/core/src/combobox-states.ts, packages/core/src/combobox-store.ts, packages/core/src/combobox-listed.ts, packages/core/src/combobox-typed.ts, packages/core/src/create-combobox.ts, packages/core/src/create-combobox-target-props.ts, formal/combobox, tests/formal-combobox-differential.test.ts, tests/support/formal-combobox-successors.ts, packages/core/tests/combobox-model.browser.test.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal combobox

## The promise

An arrow key on a closed Combobox opens it and selects the active option, or the first one. On an open one it selects the next or the previous enabled option, and goes round at an end only with a loop. Enter clicks the selected option of an open list. On an open button, Home and End select the first and the last enabled option. On a button, Enter opens a closed list and Space opens or closes it, and on a field Space, Home and End stay the field's own, and so does Enter unless an option of an open list is selected. Escape closes it. A disabled option is never selected, and the target names an option only while the list is open.

`formal/combobox/Combobox.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Combobox.cfg`. The model restates the kernel in `packages/core/src/combobox-states.ts`. `tests/formal-combobox-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/core/tests/combobox-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares whether the dropdown shows, the index the store counts from, the option that carries the mark, the one the target names and the one Enter clicks.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/combobox-states.ts`: `firstIndex`, `lastIndex`, `nextIndex`, `previousIndex`, `listedIndex`, `indexOnceUpdated`, `keyActionOf` | The pure kernel: what a key asks for, and which option each ask selects. |
| `packages/core/src/create-combobox.ts`, `packages/core/src/combobox-store.ts`, `packages/core/src/combobox-listed.ts`, `packages/core/src/create-combobox-target-props.ts` | The code that calls the kernel, which the browser replay drives through `Combobox`, `Combobox.Target` and `Combobox.Option`. |
| `formal/combobox` | The model `Combobox.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-combobox-differential.test.ts`, `tests/support/formal-combobox-successors.ts` | The kernel replay, and the number of states pinned, 2700. |
| `packages/core/tests/combobox-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph, on a field with a loop and on a button without one. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-combobox
```

## What holds

- The option with the mark is always enabled.
- With a loop, an arrow down and an arrow up undo each other.
- Without a loop, an arrow at the end stays there.
- Only Enter on an open list clicks an option.
- Home and End on an open button select its first and its last enabled option.
- An update of the index that waits gives way to a selection made after it.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Three options stand for any number of them.

## What this does not check

- A field without a loop and a button with one in the browser. The kernel replay holds both.
- `createVirtualizedCombobox`, the letters typed on a button, the pointer, the focus calls and the scroll to the selected option, which the entries of `packages/core/spec/Combobox.ts` hold.
- Options that come and go while the list is open, and an app that holds `opened`, which the same entries hold.
