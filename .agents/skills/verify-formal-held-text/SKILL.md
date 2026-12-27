---
name: verify-formal-held-text
description: Model-checks with TLC, on a hand-written TLA+ model, what a text field shows as its user types and composes text, its app takes, refuses or writes it, and it leaves the page, for an app that hears each edit and one that hears the whole text, and replays every step of the model's state graph against the kernel in packages/core/src/held-text-states.ts that Input calls and against the built TextInput in the browser. Use when a change edits what Input does with value, onInput, onChange or a composition, packages/core/src/create-held-text.ts, packages/core/src/held-text-states.ts, formal/held-text, tests/formal-held-text-differential.test.ts, tests/support/formal-held-text-successors.ts or packages/core/tests/held-text-model.browser.test.tsx.
---

# Verify formal held text

## The promise

While an app holds the text of a field, the field shows that text. Text the app refuses goes as soon as the app has heard of it: after each edit, or when the user leaves the field if the app listens to `onChange` alone. Text being composed stays until the composition ends. A field whose app holds no text keeps what the user types. A field that has left the page is not written.

When this breaks, the page shows, and the form sends, text the app does not hold, or a composition breaks off in the middle of a word.

`formal/held-text/HeldText.tla` is the hand-written TLA+ specification of that behaviour: what the app listens to, the text it holds, the text that shows, a composition, the looks at the app's text that are owed, and whether the field is on the page. TLC checks every rule of `HeldText.cfg`. `tests/formal-held-text-differential.test.ts` ties the model to the kernel: from each of the 64 states TLC reaches, the steps the kernel gives are the ones the model takes. `packages/core/tests/held-text-model.browser.test.tsx` ties the model to the page: it takes every step from every state on the built `TextInput`, and reads the text that shows before and after each look.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/held-text-states.ts`: `lookAfter`, `textToShow` | The pure kernel that decides when the field looks at the app's text and which text it then shows. |
| `packages/core/src/create-held-text.ts`: `createHeldText` | It looks after an edit, a change and a composition, and writes nothing while text is composed or once the field has left. Only the browser replay covers it. |
| `packages/core/src/Input.tsx`: `Input` | It puts those handlers on its control, for every field made on it. |
| `formal/held-text` | The model `HeldText.tla` with its `.cfg`, its chart setup `HeldText.chart.ts` and its view `HeldText.view.ts`. |
| `tests/formal-held-text-differential.test.ts`, `tests/support/formal-held-text-successors.ts` | The replay: the state graph TLC dumps against the kernel's steps, and the number of states pinned, 64. |
| `packages/core/tests/held-text-model.browser.test.tsx` | The browser replay: every step of the graph from every state, against the built library. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-held-text
```

A break that TLC reports is a rule of the model: read its path with pstack `/statechart`. A break of the first replay is a kernel and a model that differ. A break of the browser replay names the steps to take on the page: take them by hand before you call the model wrong.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Two texts stand for every text.
- The look after an edit comes before the next event, because it is a microtask of the event. The look after a composition is a task of its own, because some browsers send the last `input` event after `compositionend`, so other events can come before it.
- A look that is owed comes in the end, also while the user goes on typing.

## What this does not check

- Real keys, the caret, a number field, an app that takes text while its update loads, a handler that stops the event and a form that takes the text. `packages/core/tests/refused-text.browser.test.tsx` checks them on each field.
- A real input method. Both browser tests send the composition events from a script, in the orders that the engines send them.
- A value the app drops, where Solid empties the field, and a field whose `component` is a component of the app, which `Input` leaves to that component when its events are not the control's own.
