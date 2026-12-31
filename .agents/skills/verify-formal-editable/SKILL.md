---
name: verify-formal-editable
description: Model-checks with tla-ts, on two models in TypeScript that call the kernels in packages/core/src/editable-states.ts and packages/core/src/editable-focus-states.ts, what createEditable holds and calls as an edit starts, is submitted or cancelled and its text changes, for a text and an editing state that the component holds or an app takes or refuses, and where Editable puts the focus as its preview, its field and its buttons are pressed and left in every activationMode and submitMode, and replays every step of each model's state graph against the built hook and component in the browser project. Use when a change edits createEditable, Editable or a part of it, either kernel, packages/core/src/create-editable-focus.ts, packages/core/src/create-editable-field.ts, formal/editable or packages/core/tests/editable-model.browser.test.tsx.
---

# Verify formal editable

## The promise

An edit starts on a text and ends in one of two ways. A submit commits the text it shows. A cancel gives back the text the edit started with, whoever started it. A disabled or read-only text starts no edit. An app that holds the text or the editing state decides each change, and one that refuses keeps what it holds.

As an edit starts, the field takes the focus. As it ends in any way but leaving the component, the focus goes to the app's own element, to the preview, or to the first control when the preview takes no focus, and that starts no new edit. Leaving the component submits only when `submitMode` is `both` or `blur`, and then the focus stays where the user moved it.

`formal/editable/EditableValue.tla.ts` and `formal/editable/EditableFocus.tla.ts` are the models of those two behaviours. Their steps call the kernels in `packages/core/src/editable-states.ts` and `packages/core/src/editable-focus-states.ts`, through which the hook and the component take each step. So tla-ts checks the models' rules on the code that ships. `packages/core/tests/editable-model.browser.test.tsx` takes every step of both graphs on the built hook and component, and compares the text, the edit, the callbacks and the focused element.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/editable-states.ts`: `startOf`, `edited`, `submitted`, `cancelled` | The pure kernel that turns a command into what is asked of the text and the editing state. |
| `packages/core/src/editable-focus-states.ts`: `takesPresses`, `startsEdit`, `submitsOn`, `focusAfterExit` | The pure kernel that says what starts an edit, what submits it and where the focus goes after it. |
| `packages/core/src/create-editable.ts`: `createEditable` | The hook that steps the first kernel and calls the callbacks. |
| `packages/core/src/create-editable-focus.ts`, `packages/core/src/create-editable-field.ts`, `packages/core/src/EditablePreview.tsx` and the triggers | The component that hears the presses, the keys and the focus. |
| `formal/editable` | The two models with their chart setups and views. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/editable-model.browser.test.tsx` | The browser replays of every step of both graphs. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-editable
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/editable/EditableValue.tla.ts` and `node scripts/check-model-guards.ts formal/editable/EditableFocus.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only an edit is committed or cancelled, in one way each time.
- A cancel gives back the text at the start of the edit, unless the app refuses it.
- A text set and submitted at once is the text committed, unless the app refuses it.
- An edit starts with the focus in the field, and an exit never starts another edit.
- Leaving gives no focus back.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The browser replay makes its presses and keys itself, and moves the focus as a browser does for a press.

## What this does not check

- Real pointers and keys, a `Modal` or `Popover` around the field and a component that leaves the page while it is edited, which `packages/core/tests/editable.browser.test.tsx` and `apps/playground/tests/editable.e2e.ts` hold.
- An input method, the props, the parts and the attributes, which `packages/core/spec/Editable.ts` and `packages/core/spec/createEditable.ts` hold.
