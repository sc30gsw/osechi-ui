---
name: verify-headless-seam
description: Checks the merge order of a part bound to a UI SDK slot, for generated consumer props, component props and slot props and not only the ones a component passes today. Use when a change edits `packages/core/src/headless.ts`, `withConsumerStyle`, how a component calls `bind`, the SDK's version, or Solid, the Solid plugin or fast-check.
---

# Verify the behaviour seam

## The promise

A part bound to a behaviour slot merges the consumer's, the component's and the SDK's props in one fixed order, whatever they hold.

A part bound to a slot is given three sets of props: the consumer's and the styles' (`styled`, what `createParts` returns for the part), the component's own (`component`, the `own` entry of the map given to `bind`), and the SDK's for the slot. `bindSlot` in `packages/core/src/headless.ts` merges them in one order, whatever they hold:

- The SDK is told only attributes, the consumer's over the component's, and the id that is the consumer's, else the component's. It is told no handler, ref, class or style.
- An event reaches the consumer's handler, then the component's, then the SDK's, and stops after the first that prevents its default. An event whose default was prevented before it reached the part still reaches the consumer's and the component's handlers, but not the SDK's. A handler written as Solid's bound pair `[handler, data]` counts as one, and is called as Solid calls it on an element: with the event alone when `data` is `undefined` and Solid delegates the event, and with `data` and the event otherwise.
- A ref receives the element in the same order.
- The id is the consumer's, else the component's, else the SDK's.
- The class is ours alone, even if the SDK gave one.
- A declaration of the SDK's style gives way to ours, whether ours is an object or a string, except a placement property and a custom property, which the SDK's keeps. A style of the SDK's that is a string is read into declarations first. The placement properties are `position`, `top`, `right`, `bottom`, `left`, `inset` with its block and inline forms, and `margin` with its side, block and inline forms; the owner decided that they win over a consumer's `style`. A slot's `sdkStyle` changes what the SDK wrote before this merge: `ScrollArea` takes out the sides that its own styles set, unless it is `unstyled`, and writes the axes that scroll, and `Progress.Section` takes out all of it.
- Every other attribute the SDK returns is on the part.

Bound to the SDK's real tabs slots through `bind`, each part keeps exactly our classes and style, takes the slot's role, takes our id where we gave one and the SDK's where we did not, with the panel labelled by whichever id the tab has, and a click reaches the component's handler and then selects through the SDK unless the component prevented the default or the tab is disabled.

The type of `bind` takes a slot for the root and for each part the styles name, with the props that slot needs. It refuses a part the styles do not name, a slot the behaviour does not have, a slot given without the props it needs, a component's own props that carry a `class` or a `style`, which the part would drop, and, with an error that says why, parts whose root still takes `children`, so a component renders its children itself and an attribute the SDK changes never re-creates them. While the names of the handlers stay the same, a bound part keeps the same handlers object, so a selection changes no element in a list.

## The harm when it breaks

A consumer's handler, ref, id, class or style on a behaviour component is lost or runs in the wrong order.

A consumer's `onClick` runs after the SDK already selected, or cannot stop it. A ref points at nothing, a label points at an id no element has, the SDK's class or inline style replaces the look a consumer set. A component binds a part that does not exist and nothing says so until a user meets an element with no behaviour.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/headless.ts`: `bindSlot`, `createBehaviour`, `Behaviour`, `partId`; `packages/core/src/call-handler.ts`: `callHandler` | `bindSlot(styled, component, slot)` calls `slot` once with the attributes and merges what it returns. It reads the names of the handlers each time the part's props are read, so a handler added later is merged too, and returns the same handlers object while the names are unchanged. `createBehaviour` wraps the SDK's `usePrimitive`, and its `bind` takes the parts `createParts` returned and calls `bindSlot` once for each part in its map, with the SDK's slot getter. The SDK lets go of a part when the component that called `bind` leaves, so `packages/core/src/scroll-area-bar.tsx`, which `ScrollArea` draws once for each scrollbar, calls `bind` itself. A slot's `sdkStyle` is given the SDK's style as an object, and what it returns is merged as the SDK's. A slot's `ours` names the attributes whose value the component decides: `bindSlot` takes each from the consumer's and the component's attributes, even when that is nothing, and never from the SDK. A slot's `unheard` names the SDK's handlers the part leaves out. A slot's `around` is given the call of the SDK's handler for each event, so a component can act once the SDK has settled: `Accordion` runs its request there. A slot written as a function is called at each `part` call, so one part renders many elements. A behaviour created with an `applies` that does not hold binds each part with the attributes it is given and nothing from the SDK. `refOf` returns only the ref of a slot that needs no props: it gives the SDK an element that takes none of the slot's attributes, handlers or styles, so nothing is merged. `packages/core/src/tell-agent-of-text.ts` is its caller, and `packages/core/tests/agent-text.browser.test.tsx` holds it in the ordinary browser run, not in this check. `callHandler` calls a handler written as a function with the event, and a bound pair `[handler, data]` as Solid calls it on an element: with the event alone when `data` is `undefined` and the event is delegated, and with `data` and the event otherwise. |
| `packages/core/src/parts.ts`: `createParts`, `rootPart`; `packages/core/src/carried-styling.ts`: `carriersOf`; `packages/core/src/part-attributes.ts`: `givenAttributes`; `packages/core/src/part-ownership.ts`: `ownershipOf`; `packages/core/src/part-sources.ts`: `partClass`, `partStyle` | `createParts` returns `{ root, part }` and knows nothing of a behaviour. `bind` takes the root's props from `root` and another part's from `part(name, given)`, with the `given` of its slot. A part the map leaves out is styled with what `part` is asked with. |
| `packages/core/src/styles-api.ts`: `withConsumerStyle`, `objectStyleOf`; `packages/core/src/css-syntax.ts`: `writtenStyle`, `declarationsIn` | `withConsumerStyle` puts its first argument's declarations before the second's and its third's after both, and leaves out a declaration whose value is `undefined` or `null`. When the second is a string it writes one string, with that string through `writtenStyle`; otherwise it writes one object, where a property given again takes its later place. `bindSlot` reads the SDK's style with `objectStyleOf`, which reads a string into an object through `declarationsIn`, then gives `withConsumerStyle` the SDK's style first, ours second, and the SDK's placement and custom properties third. |
| `packages/core/tests/headless.test.tsx` | The check. Its first test draws three sets of props and a stand-in slot. Another binds a probe component to the SDK's tabs slots and renders it with Solid's server renderer from `packages/core/dist`. The tests whose names start `bind takes` or `bind refuses` hold the type of `bind`, which `vp check` evaluates. |
| `packages/core/tests/bound-pair.browser.test.tsx` and `packages/core/tests/style-string.test.tsx` | `bound-pair.browser.test.tsx` clicks a `Box` and a `Tabs.Tab` given the same bound pair for `onClick` and `onFocus`, with `data` `undefined` and with `data`, in each installed engine, and holds that both are called the same way. It also clicks a `Button` and a `CloseButton` and presses an `InputLabel` given the same bound pair, and holds that each is called as `Box` is. `style-string.test.tsx` gives `bindSlot` an SDK style written as a string and holds that it keeps the SDK's placement and custom properties, and that `objectStyleOf` reads a string into declarations. |
| `packages/core/src/button-behaviour.ts`: `createButtonBehaviour` | A `Button`, an `IconButton` or a `CloseButton`, which all call it, binds the SDK's `button` only while its root is a native `button`, with `renderRoot` unset or `null` and `component` set to `"button"`, since the SDK gives any other root a role, a tab stop and key activation. Its `ours` names `type`, `disabled`, `aria-disabled`, `data-disabled` and `data-slot`. |
| `packages/core/tests/button-server.test.tsx`, `packages/core/tests/button-oracle.ts`, `packages/core/tests/button-cases.ts` | The check for it on the server. It draws a root, its props and its attributes, given as props and as the root's attributes, and compares the markup with an oracle written apart from the component. |
| `apps/playground/tests/behaviour-seam.e2e.ts` | It holds, in each installed engine, what the server renderer cannot show: a handler given to a tab after the first render reaches it; every tab of the controlled list stays the element it was, and an element passed as a section is created once, across a click, an arrow key and a handler given to the list later; tabs in a shadow root keep focus and their arrow keys; the ids `partId` makes from generated values can be referenced; and, after hydration and again after clicks and keys on the tabs, the parts carry no `style` attribute or class and the page no `style` on `<html>` and no `inert` element but what the library and the app give, as `runTimeWrites` in `apps/playground/tests/support/run-time-writes.ts` reads them. |
| `apps/playground/src/sections/TabsSection.tsx`, `apps/playground/src/sections/tabs-setups.ts` and `apps/playground/tests/support/tabs.ts` | The section renders the lists `tabs-setups.ts` names, among them the controlled list with the `Count hovers over Drafts` and `Count hovers over the list` buttons, the tabs a button renders in a shadow root, and the list whose values the `Tab values` field sets. `tabs.ts` finds those lists and tabs and reads their selection and focus. |
| `e2e.config.ts` and `apps/playground/tests/support/e2e-playground.ts`: `test` | `e2e.config.ts` serves the production build of the playground, `dist/server/node.js`, once for each installed engine. `test` opens the page and waits for hydration before each test, and after it fails the test on any console error, warning or page error that the page recorded. |
| `apps/playground/tests/support/run-time-writes.ts`: `runTimeWrites` | It reads what the page carries at run time: the rules the SDK added outside its layer, the library's rules that name no library layer, `!important` rules outside the SDK's layer, the hidden rule, `style` attributes on the `Tabs` parts and on `<html>`, `inert` elements, and classes on the `Tabs` parts that neither the library nor the app gave. |
| `tests/support` | It builds the library and the app in production mode before any test. `solid-diagnostics-check.ts`, a setup file of the node project, holds each test, and what runs between tests, to no Solid development diagnostic through `tests/support/solid-diagnostics.ts`. |
| `vite.config.ts` | It sets the test include globs, the global setup, the node project's setup files and the Solid plugin. |
| `@ui-sdk/core`, `@ui-sdk/solid`, `solid-js`, `@solidjs/signals`, `@solidjs/web`, `@solidjs/compiler`, `@solidjs/vite-plugin` and `fast-check` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-headless-seam --run
```

The first evaluates the type test. The others build the library and the app before any test. With `CI` set, all three engines must be installed.

## The tool and why

No model checker or verifier runs on a Solid component or on the SDK, so this is not a proof. The merge order is a pure function of three objects, so the first test generates the objects and a stand-in for the slot with fast-check and checks the function on the real code. The test against the SDK's slots generates our props and the tab's slot props and checks the same order against the SDK itself, rendered on the server. What `bind` refuses is a fact about a type, so the compiler checks it.

## What a pass covers

- `generatedRuns` draws per run of the stand-in test, as `headless.test.tsx` sets it. Each of the three sources may give an id, a ref, a class, a style as an object or a string, any of four attributes, and any of `onClick`, `onKeyDown` and `onFocus`, each a plain function or a bound pair, each preventing the default or not.
- As many draws per run against the SDK's `root`, `list`, `tab` and `panel` slots: a consumer class and id on the root, a component id on the tab, the tab disabled or not, and a component click handler that prevents the default or not.
- A symbol key of ours does not break the binding.
- Each shape of what is given to `bind` that those type tests list: maps it takes and maps it refuses, and roots it takes and roots that still take `children`, which it refuses. Each is given as a type, so the answer is the same for a map written inline and for one held in a constant.
- In each installed engine, one handler given after the first render, the identity of every tab of one list across a click, an arrow key and a handler given later, the arrow keys in a shadow root, `generatedRuns` generated sets of tab values, as `behaviour-seam.e2e.ts` sets it, drawn from the fixed seed in `checks.ts`, and what the page writes at run time after hydration and after the clicks and keys of one sequence.
- In each installed engine, a click on a `Box` and on a `Tabs.Tab` given one bound pair, with `data` `undefined` and with `data`.
- In each installed engine, a click on a `Button` and a `CloseButton` and a press on an `InputLabel` given the same bound pair, held to the call `Box` makes.
- An SDK style written as a string, for the fixed strings `style-string.test.tsx` lists.

## What a pass does not cover

- Handlers and refs of the generated props in a browser. The stand-in test calls merged handlers with a stand-in event, and the SDK test calls the tab's click handler directly in Node. `behaviour-seam.e2e.ts` holds one handler given after the first render; `consumer.e2e.ts` each root's ref.
- A ref given after the first render. `bindSlot` reads the refs once, when it binds.
- The `csp-nonce` meta `createBehaviour` writes before it binds, which `verify-run-time-styles` checks.
- An SDK slot whose attributes include a style. No tabs slot has one, so the style order and the list of placement properties are checked against the stand-in only. The SDK's dialog and popover write their placement to the element directly, not through the slot, so the list matters for a slot that returns a `style`, such as tree or rating.
- A part repeated inside one component, such as an option rendered from data. `bind` binds each part of its map once, and no component binds one per item.
- The selection of `Tabs`. `.agents/skills/verify-formal-tabs` covers that.
- Firefox and WebKit where they are not installed.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/tabs.md`.

## Reading a failure

- **The stand-in test fails.** fast-check prints the three drawn sources under `Counterexample`. Say which rule broke in the terms above, for example "a component handler that prevents the default did not stop the SDK's". A failure in `expect(seen)` means the SDK is being told something other than attributes.
- **The SDK test fails on a class, a style or a role.** The SDK's slot began to write a class or a style attribute, or its role changed. Read the SDK's release notes before changing `bindSlot`.
- **The SDK test fails on `aria-labelledby`.** The SDK no longer labels the panel by the id it was told. A component's own id reaches the SDK only through `bindSlot`'s attributes.
- **`vp check` fails in `headless.test.tsx` with `Expected: literal boolean`.** The type of `bind` began to take a map it refused, or to refuse one it took. The line names which.
- **The browser test fails on `its own`.** An `aria-controls` or `aria-labelledby` names no element, or more than one. fast-check prints the tab values; a value with a space or a `%` points at `partId`.
- **A probe fails because a component is outside its context.** Check which package instance made the context before changing the component: a context imported from source is not the one a built component reads. Probe the built public API, or keep a test-local miniature and its context in the same test harness.

## When the change is intended

- A new source of props in the order, or a new kind of prop: change `bindSlot`, then the sources and the expectations in the first test, from the rule you intend, before you rerun.
- A new shape of the map given to `bind`, such as a part bound once per item: add it to the type test with the answer you intend.
- Upgrading the SDK, Solid or fast-check: run both commands.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-headless-seam --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
