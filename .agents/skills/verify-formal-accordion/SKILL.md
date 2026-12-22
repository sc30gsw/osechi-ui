---
name: verify-formal-accordion
description: Model-checks which items of Accordion are open and where the arrow keys, Home and End move focus with TLC on a hand-written TLA+ model, for three controls, every disabled set that leaves one enabled, with and without multiple, disableCollapse and loop, and replays every step of the model's state graph against the focus kernel in packages/core/src/roving-step.ts that Accordion calls through packages/core/src/step-over-disabled.ts and against the playground's modelled and kept accordions in every engine, with an agent that sets the open items through the UI SDK's agent function as a step of its own. Use when a change edits Accordion or its parts, packages/core/src/roving-step.ts, packages/core/src/step-over-disabled.ts, packages/core/src/accordion-request.ts, formal/accordion, tests/formal-differential.test.ts, tests/support/formal-successors.ts, the playground's accordion setups or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal accordion

## The promise

A press on an enabled control of an `Accordion` opens its item and, unless `multiple`, closes the open one; a press on the open item closes it unless `disableCollapse` keeps one item open; a disabled control never opens its item. ArrowDown and ArrowUp move focus to the next and the previous enabled control, wrapping only with `loop`, Home and End to the first and the last enabled control, and no key opens or closes an item. An agent that calls the accordion's `setValue` through the UI SDK's agent function, `createAgent`, sets the open items to any set of enabled items, one at most unless `multiple`, moves no focus, and never closes the item `disableCollapse` keeps open.

`formal/accordion/Accordion.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Accordion.cfg`. The open set and focus are the library's: the model restates `toggled` and `acceptsTheRequest` in `packages/core/src/accordion-request.ts`, and `stepPastDisabled` in `packages/core/src/roving-step.ts`, which `Accordion` calls through `stepOverDisabled` in `packages/core/src/step-over-disabled.ts`. `tests/formal-differential.test.ts` ties the model to the kernel: from every state TLC reaches, the focus steps `stepPastDisabled` gives are the steps the model takes, and the open sets are those `toggled` and `acceptsTheRequest` give. `apps/playground/tests/accordion.model.e2e.ts` ties it to the page: from each of the 7 states that presses and keys reach from the playground's modelled accordion, and from the states they reach from the playground's kept accordion with `disableCollapse`, it presses each control, the disabled one too, and each key, in every engine, and compares the open items, their panels and the focused control with the model.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/roving-step.ts`: `movementKeys`, `stepPastDisabled` | The pure kernel `Accordion` calls for the keys it handles and the control a key moves focus to. |
| `packages/core/src/accordion-request.ts`: `toggled`, `acceptsTheRequest` | The kernel `Accordion` calls for every request: `toggled` gives the open items a press on a control asks for, from the items the requests before it in the same tick asked for, and `acceptsTheRequest` says whether `Accordion` takes them. `Accordion` cancels every change of the SDK's own with `sdk.cancel()` and pushes the value it took to the SDK. It takes no request that leaves no item open while an item is open with `disableCollapse` and one item at most. The SDK's own `close`, `toggle` and `closeAll` refuse that request, its `setValue` does not. `Toggled` and `AcceptsTheRequest` in the model restate the two, and the differential calls them from every state. The model takes one request at a time; `packages/core/tests/accordion.browser.test.tsx` makes several in one tick. `packages/core/tests/accordion-agent.browser.test.tsx` drives the request through `createAgent` on an accordion with `disableCollapse`. |
| `packages/core/src/step-over-disabled.ts`: `stepOverDisabled` | The DOM shell `Accordion` calls for a key on a control. Accordion passes the `everyMove` claim, counts a control disabled only when it matches `:disabled`, keeps the layout vertical, scopes the list to the controls of the nearest accordion root, and still steps a key a consumer already prevented. When the step is handled the shell prevents the key's default and focuses the control it steps to. Only the page replay covers it. |
| `packages/core/src/Accordion*.tsx`, `packages/core/src/accordion-context.ts` | `Accordion` gives the SDK's accordion `multiple` from its `multiple` prop and `collapsible` as the opposite of `disableCollapse`, and binds `stepOverDisabled`'s `onKeyDown` on each control. Only the page replay covers it. |
| `formal/accordion` | The model `Accordion.tla` with its `.cfg`, its chart setup `Accordion.chart.ts`, its setups and its view `Accordion.view.ts`. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay: the state graph TLC dumps against the code's steps, and the number of states pinned. |
| `apps/playground/src/sections/accordion-setups.ts`, `apps/playground/tests/accordion.model.e2e.ts`, `apps/playground/tests/dev/accordion-agent.model.e2e.ts`, `apps/playground/tests/support/accordion-replay.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every press and key of the graph from the modelled accordion's start and from the kept accordion's start, against the built playground, and every agent request from every state of each, with the presses and keys from the states only an agent reaches, against the development playground, where the page imports the built `packages/core/dist/headless.js` through Vite so the agent reaches the page's own copy of the SDK. Each accordion carries an accessible name, and the agent finds it by that name. An agent's request for the disabled third item must change nothing, an agent that sets no item on the kept accordion is refused, and the agent is told its step took exactly when the accordion then shows what it asked for. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-accordion
```

## What holds

- One item is open at most unless `multiple` (`Accordion 1`).
- With `disableCollapse` and one item at most, an item stays open once one was pressed (`Accordion 1`).
- A disabled control never opens its item.
- ArrowDown, ArrowUp, Home and End move focus among the enabled controls and leave the items as they were (`Accordion 3`).
- Without `loop`, ArrowDown never moves focus back and ArrowUp never moves it on.
- A press focuses the control it pressed.
- An agent's request that leaves an item open is taken: the state rule `anAgentsRequestThatLeavesAnItemOpenIsTaken` fails a model that refuses it.
- An agent's request never closes the item `disableCollapse` keeps open once a control was pressed: without `acceptsTheRequest`, TLC breaks `disableCollapseKeepsAnItemOpenOncePressed` in three states (press the first control, then an agent sets no item).

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Three controls stand for any number: each rule speaks of a control and its neighbours, and three give a first, a middle and a last.
- A disabled control is a native disabled button: no press reaches it and Tab skips it, so the model gives it no step.
- The model has no `value` change from the app: a controlled `Accordion` pushes the value it is given to the SDK as the SDK's own step.

## What this does not check

- The page at setups other than the playground's modelled accordion (single, collapsible, `loop`, the third control disabled) and its kept accordion (single, `disableCollapse`, `loop`, the third control disabled); the differential covers the rest against the code. `accordion.browser.test.tsx` presses controls in one tick on accordions of its own, and `accordion-agent.browser.test.tsx` also drives the cancelled request, on one accordion of its own.
- An agent's request for more than one item without `multiple`, which the SDK cuts to its first item, and the SDK's `setValue(null)`, which throws in the SDK.
- The panel's transition, `keepMounted` and the look, which `verify-component-spec` and `verify-visual-spec` check.
