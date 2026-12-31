---
name: verify-formal-accordion
description: Model-checks which items of Accordion are open and where the arrow keys, Home and End move focus with tla-ts, on a model in TypeScript that calls the kernels in packages/core/src/roving-step.ts and packages/core/src/accordion-request.ts, for three controls, every disabled set that leaves one enabled, with and without multiple, disableCollapse and loop, and replays every step of the model's state graph against the playground's modelled and kept accordions in every engine, with an agent that sets the open items through the UI SDK's agent function as a step of its own. Use when a change edits Accordion or its parts, createAccordion, packages/core/src/create-accordion-state.ts, packages/core/src/roving-step.ts, packages/core/src/step-over-disabled.ts, packages/core/src/accordion-request.ts, formal/accordion, the playground's accordion setups or apps/playground/tests/support/graph-replay.ts.
---

# Verify formal accordion

## The promise

A press on an enabled control of an `Accordion` opens its item and, unless `multiple`, closes the open one; a press on the open item closes it unless `disableCollapse` keeps one item open; a disabled control never opens its item. ArrowDown and ArrowUp move focus to the next and the previous enabled control, wrapping only with `loop`, Home and End to the first and the last enabled control, and no key opens or closes an item. An agent that calls the accordion's `setValue` through the UI SDK's agent function, `createAgent`, sets the open items to any set of enabled items, one at most unless `multiple`, moves no focus, and never closes the item `disableCollapse` keeps open.

`formal/accordion/Accordion.tla.ts` is the model of that behaviour. A key calls `stepPastDisabled` in `packages/core/src/roving-step.ts`, which `Accordion` calls through `stepOverDisabled` in `packages/core/src/step-over-disabled.ts`, and an agent's request calls `acceptsTheRequest` in `packages/core/src/accordion-request.ts`. So tla-ts checks the model's rules for both on the code that ships. A press is the UI SDK's accordion's to answer, so the model restates that protocol by hand. `apps/playground/tests/accordion.model.e2e.ts` ties the model to the page: from each of the 7 states that presses and keys reach from the playground's modelled accordion, and from the states they reach from the playground's kept accordion with `disableCollapse`, it presses each control, the disabled one too, and each key, in every engine, and compares the open items, their panels and the focused control with the model.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/roving-step.ts`: `movementKeys`, `stepPastDisabled` | The pure kernel `Accordion` calls for the keys it handles and the control a key moves focus to. |
| `packages/core/src/accordion-request.ts`: `acceptsTheRequest` | The kernel `Accordion` calls in `onValueChange` before it takes a request, and the commands of `createAccordion` before theirs, through `packages/core/src/create-accordion-state.ts`: a request that leaves no item open is cancelled with `sdk.cancel()` while an item is open with `disableCollapse` and one item at most. The SDK's own `close`, `toggle` and `closeAll` refuse that request, its `setValue` does not. The model calls it from every state. `packages/core/tests/accordion-agent.browser.test.tsx` drives the request through `createAgent` on an accordion with `disableCollapse`. |
| `packages/core/src/step-over-disabled.ts`: `stepOverDisabled` | The DOM shell `Accordion` calls for a key on a control. Accordion passes the `everyMove` claim, counts a control disabled only when it matches `:disabled`, keeps the layout vertical, scopes the list to the controls of the nearest accordion root, and still steps a key a consumer already prevented. When the step is handled the shell prevents the key's default and focuses the control it steps to. Only the page replay covers it. |
| `packages/core/src/Accordion*.tsx`, `packages/core/src/accordion-context.ts`, `packages/core/src/create-accordion-state.ts` | `Accordion` gives the SDK's accordion `multiple` from its `multiple` prop and `collapsible` as the opposite of `disableCollapse`, and binds `stepOverDisabled`'s `onKeyDown` on each control. Only the page replay covers it. |
| `packages/core/src/shown-value.ts`: `isUserPress`, `landUserPress` | Accordion calls them once the SDK has settled a press, to show it before the load that `onChange` starts. The replay presses by script, so `packages/core/tests/shown-value.browser.test.tsx` covers a trusted press. |
| `formal/accordion` | The model `Accordion.tla.ts`, its chart setup `Accordion.chart.ts`, its setups and its view `Accordion.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `apps/playground/src/sections/accordion-setups.ts`, `apps/playground/tests/accordion.model.e2e.ts`, `apps/playground/tests/dev/accordion-agent.model.e2e.ts`, `apps/playground/tests/support/accordion-replay.ts`, `apps/playground/tests/support/graph-replay.ts` | The page replay: every press and key of the graph from the modelled accordion's start and from the kept accordion's start, against the built playground, and every agent request from every state of each, with the presses and keys from the states only an agent reaches, against the development playground, where the page imports the built `packages/core/dist/headless.js` through Vite so the agent reaches the page's own copy of the SDK. Each accordion carries an accessible name, and the agent finds it by that name. An agent's request for the disabled third item must change nothing, an agent that sets no item on the kept accordion is refused, and the agent is told its step took exactly when the accordion then shows what it asked for. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-accordion
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/accordion/Accordion.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- One item is open at most unless `multiple` (`Accordion 1`).
- With `disableCollapse` and one item at most, an item stays open once one was pressed (`Accordion 1`).
- A disabled control never opens its item.
- ArrowDown, ArrowUp, Home and End move focus among the enabled controls and leave the items as they were (`Accordion 3`).
- A key moves focus to the next enabled control that way, and stays where there is none and no `loop`.
- A press focuses the control it pressed.
- An agent's request that leaves an item open is taken: the rule `anAgentsRequestThatLeavesAnItemOpenIsTaken` fails a kernel that refuses it.
- An agent's request never closes the item `disableCollapse` keeps open once a control was pressed: without `acceptsTheRequest`, `anAgentClosesTheLastItemUnlessOneStaysOpen` breaks.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Three controls stand for any number: each rule speaks of a control and its neighbours, and three give a first, a middle and a last.
- A disabled control is a native disabled button: no press reaches it and Tab skips it, so the model gives it no step.
- The open set is the SDK's protocol, restated. The model has no `value` change from the app: a controlled `Accordion` pushes the value it is given to the SDK as the SDK's own step.

## What this does not check

- The page at setups other than the playground's modelled accordion (single, collapsible, `loop`, the third control disabled) and its kept accordion (single, `disableCollapse`, `loop`, the third control disabled); the model covers the rest. The browser test of `accordion-agent.browser.test.tsx` also drives the cancelled request, on one accordion of its own.
- An agent's request for more than one item without `multiple`, which the SDK cuts to its first item, and the SDK's `setValue(null)`, which throws in the SDK.
- The commands of `createAccordion`: `expand`, `collapse`, `toggle`, `expandAll` and `collapseAll`. `packages/core/spec/createAccordion.ts` checks what each asks for, and unlike an agent they open an item whose control is disabled.
- The panel's transition, `keepMounted` and the look, which `verify-component-spec` and `verify-visual-spec` check.
