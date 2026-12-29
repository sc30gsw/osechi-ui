---
name: verify-formal-native-select
description: Model-checks with TLC, on a hand-written TLA+ model, which option one NativeSelect shows as its app writes or drops the value, its user chooses, its options are made again or change, its form is reset and it leaves the page, and replays every step of the model's state graph against the kernel in packages/core/src/native-select-states.ts that NativeSelect calls and against the built NativeSelect in the browser. Use when a change edits NativeSelect, packages/core/src/NativeSelect.tsx, packages/core/src/native-select-states.ts, packages/core/src/native-select-value.ts, packages/core/src/native-select-options.tsx, formal/native-select, tests/formal-native-select-differential.test.ts, tests/support/formal-native-select-successors.ts or packages/core/tests/native-select-model.browser.test.tsx.
---

# Verify formal native select

## The promise

While an app holds a value that an option has, the `NativeSelect` shows that option: after a choice the app refuses, after its options are made again, change their value or are switched on or off, and after the app writes the value. A value that no option has shows the first enabled option. A dropped value leaves the last choice, and the select is then the user's. On a page rendered in the browser, a form reset shows the first enabled option until the next of those changes. A select that has left the page reads no value and writes no choice.

When this breaks, the form sends an option the app does not hold, or the page throws after the select has left.

`formal/native-select/NativeSelect.tla` is the hand-written TLA+ specification of that behaviour: the value the app holds, the options, the one that shows, whether the select owes a look at the value, and whether it is on the page. TLC checks every rule of `NativeSelect.cfg`. `tests/formal-native-select-differential.test.ts` ties the model to the kernel: from each of the 87 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/native-select-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `NativeSelect`, and reads the option that shows before and after the look.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/native-select-states.ts`: `optionToShow` | The pure kernel that decides which option shows for a value, the options and the one that shows now. |
| `packages/core/src/NativeSelect.tsx`: `NativeSelect` | It shows a written value at once, looks again after a choice and after its options change, and forgets the value when it leaves. Only the browser replay covers it. |
| `packages/core/src/native-select-value.ts`: `showValue` | It chooses the option the kernel names, for a select of one value. |
| `packages/core/src/native-select-options.tsx`: `NativeSelectOptions` | Options given as children. Those of `data` are left to `verify-component-spec`. |
| `formal/native-select` | The model `NativeSelect.tla` with its `.cfg`, its chart setup `NativeSelect.chart.ts` and its view `NativeSelect.view.ts`. |
| `tests/formal-native-select-differential.test.ts`, `tests/support/formal-native-select-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 87. |
| `packages/core/tests/native-select-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-native-select
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two option texts and six lists, with one option disabled at most. A value whose option is not in the list stands for every value that no option has.
- A look is one step. In the code it is a task of its own after a `change` event, so that every listener of the event hears the choice first, or the call of the `MutationObserver`.
- What a browser shows after its options are made again, and after a reset of a page rendered in the browser, is the HTML standard's: the first enabled option.

## What this does not check

- A reset on a page the server rendered. The server marks the option of the app's value as the default, so a reset shows that option, also once the app holds another value.
- A choice by a real key or pointer. The browser replay makes each choice from a script, because a key press returns only after the look, and the model takes steps between the two. `packages/core/tests/native-select.browser.test.tsx` presses a real key, and a listener on the form hears the choice before the look.
- `multiple`, `defaultValue`, two options with one value, and `data`, which the `NativeSelect` entries of `verify-component-spec` and `packages/core/tests/native-select.browser.test.tsx` check.
- An option that is switched on in a select that shows nothing, where the browser may choose it by itself. The same browser test checks it for a held value.
- A choice while the app's update loads. The app of the model answers at once, but Solid holds a write until what it loads has arrived, and the select then looks at the newest value, or at the one the page still holds while no option has the newest or it has not loaded. The same browser test takes, refuses, repeats and drops a choice there.
- A value or options that arrive late from an async source.
