---
name: verify-formal-held-text
description: Model-checks with TLC, on a hand-written TLA+ model, what a text field shows as its user types and composes text, its app takes, refuses or writes it, and it leaves the page, for an app that hears each edit and one that hears the whole text, and replays every step of the model's state graph against the kernel in packages/core/src/held-text-states.ts that Input calls and against the built TextInput in the browser. Use when a change edits what Input does with value, onInput, onChange or a composition, packages/core/src/create-held-text.ts, packages/core/src/held-text-states.ts, formal/held-text, tests/formal-held-text-differential.test.ts, tests/support/formal-held-text-successors.ts or packages/core/tests/held-text-model.browser.test.tsx.
---

# Verify formal held text

## The promise

While an app holds the text of a field, the field shows that text. Text the app refuses goes as soon as the app has heard of it: after each edit, or when the user leaves the field if the field has an `onChange`. A field with neither handler keeps what the user types, because its app may read it on a submit or a blur. A look leaves text being composed until the composition ends; a new text from the app still replaces it. A field whose app holds no text keeps what the user types. A field that has left the page is not written.

When this breaks, the page shows, and the form sends, text the app does not hold, or a composition breaks off in the middle of a word.

`formal/held-text/HeldText.tla` is the hand-written TLA+ specification of that behaviour: what the app listens to, the text it holds, the text that shows, a composition, the looks at the app's text that are owed, and whether the field is on the page. TLC checks every rule of `HeldText.cfg`. `tests/formal-held-text-differential.test.ts` ties the model to the kernel: from each of the 70 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/held-text-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `TextInput`, on the shortest path from each start, and reads the text that shows after each step and once every look has come.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/held-text-states.ts`: `lookAfter`, `textToShow` | The pure kernel that decides when the field looks at the app's text and which text it then shows. What it does with a number is left to `packages/core/tests/refused-text.browser.test.tsx`. |
| `packages/core/src/create-held-text.ts`: `createHeldText` | It looks after an edit, a change and a composition, and writes nothing while text is composed or once the field has left. Only the browser replay covers it. |
| `packages/core/src/Input.tsx`: `Input` | It puts those handlers on its control, for every field made on it. |
| `formal/held-text` | The model `HeldText.tla` with its `.cfg`, its chart setup `HeldText.chart.ts` and its view `HeldText.view.ts`. |
| `tests/formal-held-text-differential.test.ts`, `tests/support/formal-held-text-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 70. |
| `packages/core/tests/held-text-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-held-text
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two texts stand for every text.
- The user's edit and the app's answer are one step. The look after an edit is a microtask of the event, so it comes before the next event. Solid delegates `input`, so every Solid handler of the event has run by then.
- The look after a change is a task of its own, because Solid does not delegate `change`: a handler on a form runs after the field's, and a blur follows. The look after a composition is one too, because some browsers send the last `input` event after `compositionend`.
- A look that is owed comes in the end, also while the user goes on typing.

## What this does not check

- Real keys, the caret, a number field and an unfinished number, an app that takes text while its update loads, a field with both `onInput` and `onChange`, a field with neither, a handler that stops the event, and a form that takes the text from `onInput` or from `onChange`. `packages/core/tests/refused-text.browser.test.tsx` checks them on each field.
- A real input method. Both browser tests send the composition events from a script, in the orders that the engines send them.
- A value the app drops, where Solid empties the field, and a `component` of the app that calls its handlers with something other than the control's own event, which `Input` hands on as they are.
