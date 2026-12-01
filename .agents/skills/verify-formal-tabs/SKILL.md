---
name: verify-formal-tabs
description: Model-checks the selection and roving focus of `Tabs` with tla-ts, for every list of up to four tabs, every disabled set and every orientation, direction, wrap and activation, proves that the SDK's roving step after the library's step over disabled tabs moves focus where the roving list says, replays every step of each model's state graph against the real kernel and the built playground in every engine, and runs generated sequences of clicks and keys from a fresh page load against the same spec, with a drive that waits for hydration and reports a click that misses its tab. Use when a change edits `Tabs` or another behaviour component, `packages/core/src/roving-step.ts`, `packages/core/src/step-over-disabled.ts`, `packages/core/src/headless.ts`, a model, view or chart setup under `formal/tabs`, the setups the playground renders, the graph reader, or tla-ts, the SDK, Solid, the Solid plugin, Playwright or fast-check.
---

# Verify Tabs formally

## The promise

Focus and selection in every list of tabs move the way the tabs pattern says, for every click and key from every state.

The models under `formal/tabs` are the specification of the selection and roving focus of `Tabs`. `Tabs` calls `stepPastDisabled`, the kernel that `formal/tabs/step-over.model.ts` checks, through `stepOverDisabled`. The replay holds the page to the state graphs of the roving list and the controlled list, and the kernel, run as JavaScript, to the graph of the step over. `tests/formal-kernels.test.ts` holds the kernel to the models: every value a kernel module exports is compiled into a model that tla-ts passes, a source of its library imports it, and a model takes nothing else from a library's sources.

For every list of two to four tabs, every set of disabled tabs that leaves one enabled, both orientations, both directions, with or without wrapping, with arrows that select or not, and with a click on the selected tab that deselects it or not:

- Focus and selection rest only on an enabled tab, the list's one tab stop is the tab that has focus while focus is in the list, else the selected tab, else the first enabled one, and where arrows select, a selected tab is the focused one.
- A click, Enter or Space selects the tab, or selects none where the list deselects and the tab was selected. Enter and Space never move focus.
- An arrow along the orientation, Home or End moves focus to the next enabled tab that way, wrapping where the list wraps, and selects it where arrows select. In a right-to-left list the left and right arrows change places. An arrow across the orientation changes nothing.
- A click on a disabled tab changes nothing.
- Every row of the keyboard table beside `tabsSetups` holds.

The SDK's own roving step, which `stepPastDisabled` leaves a key to unless the tab it points at first is disabled, moves focus where the roving list says, and is never sent to a disabled tab.

In a controlled list the shown tab is the app's value. Every request is heard by the app, once. An app that holds its value keeps it, and an app's value changes only to the tab it was asked for, or to none from its own button. A click on a tab whose own handler refuses it asks for nothing. The tab stop is the tab an arrow focused or whose request the app took, and goes back to the app's value, else the first tab, when a click moves focus to another tab, since the SDK moves the stop only when its store changes, an arrow moves focus or a tab loses focus.

The page agrees with the models step for step, at once and after it settles: every click and key from every state the models reach in each list of tabs the playground renders.

For any sequence of clicks and keys on an instance of a behaviour component that the playground renders, from a fresh page load, what the page shows is what a model of that instance says. The model knows only what a user could know about the instance, and nothing about the code. For `Tabs` it holds two facts, the selected tab and the focused tab, and knows the list's tabs and which are disabled, its orientation, its direction, whether it wraps, whether an arrow selects, and whether a click on the selected tab selects none. After every action of a generated sequence the selected tab, the focused tab and the panel shown are the model's, the list has one tab stop, the tab stop is the focused tab, else the selected tab, whenever one is, and the tabs that carry `data-active` are exactly the ones whose `aria-selected` is `true`.

Each behaviour component has one row here. The next one adds a row, a setups module and its checks, and a model only where the roving list does not describe it.

| Component | Setups the playground renders | Model | Checks |
| --- | --- | --- | --- |
| `Tabs` | `apps/playground/src/sections/tabs-setups.ts` | `formal/tabs/roving-list.ts`, run on each setup's tab names through `namedLists`, `afterClickByName` and `afterKeyByName` in `apps/playground/tests/support/tabs.ts` | `apps/playground/tests/tabs-protocol.test.ts` and `apps/playground/tests/tabs.test.ts` |

## The harm when it breaks

A keyboard or pointer user loses track of the selected tab, or cannot reach a tab.

Focus rests on a tab the user cannot select, an arrow selects a disabled tab or skips an enabled one, a key across the orientation moves the selection, the list has no tab stop, a controlled list shows a value the app does not hold, or a request never reaches the app.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/roving-step.ts`: `stepPastDisabled` | The kernel, in tla-ts's TypeScript subset, with no DOM, loop or string method. For a key on the item at `from` it handles the key only when the item the key points at first is disabled, and then walks to the next enabled item that way, wrapping where the list loops, or stays at `from`. Otherwise it leaves the key to the SDK. `formal/tabs/step-over.model.ts` imports it, so the model checks the code itself. |
| `packages/core/src/step-over-disabled.ts`: `stepOverDisabled` | The DOM shell around the kernel. It returns `onKeyDown` for the list, which runs before the SDK's key handler, and `item(value)`, a ref by which each item registers its value. It reads which items are disabled, the orientation from `data-orientation` on the list and the direction from the list's computed style, calls `stepPastDisabled`, prevents the default when it handles the key so the SDK leaves the key alone, focuses the item it steps to and calls `activate` with the value that item registered. Only the replay on the playground covers it. |
| `packages/core/src/Tabs*.tsx`, `packages/core/src/tabs-context.ts` | `Tabs` gives the SDK the value, the orientation, the loop and automatic or manual activation, puts the shell's `onKeyDown` on the list before the SDK's, deselects on a click on the selected tab where `allowTabDeactivation` is set, and in a controlled list shows `value` and tells `onChange` each request. |
| `packages/core/src/headless.ts`: `createBehaviour`, `bindSlot` | A component's own handler for an event runs before the SDK's, and the SDK's does not run once the default is prevented. |
| `formal/tabs` | The models, the spec they share, their chart views and the setup each chart draws. `formal/tabs/roving-list.ts` specifies the roving list on indexes, through `afterClick`, `afterKey` and `tabStopOf`, and `formal/tabs/roving-list.model.ts` narrows its indexes to the model's tabs. `formal/tabs/step-over.model.ts` composes the SDK's roving step, restated from the pinned SDK's `moveIndex` and `stepFor`, with the kernel. `formal/tabs/controlled-tabs.model.ts` restates a controlled list whose app hears each request in a fair step of its own, and where the SDK keeps its tab stop. `formal/tabs/setups.ts` reads the playground's setups as the models' variables, for the replay and the views. |
| `apps/playground/src/sections/tabs-setups.ts`, `apps/playground/src/sections/TabsSection.tsx` | The section renders every entry of `tabsSetups` as a set of tabs whose list is named for the entry, with the entry's direction as `dir` and each panel's text from `panelOf`, and the `Controlled` and `Held` lists from `controlledSetups`: their value, whether the app follows `onChange`, and the tab whose own handler refuses a click. `keyboardTable` holds the tabs pattern written by hand, in the tabs' names. |
| `apps/playground/tests/support/tabs.ts`: `namedLists`, `afterClickByName`, `afterKeyByName`, `stateOf`, `stateFrom`, `snapshotOf`, `clickTab` | The adapter by which the keyboard table and the generated check run the spec on the tabs' names, and the reader of the selected tab, the focused tab and the tabs with `tabindex` 0 by their index in the list, named from the setups module, of the panels displayed and of the tabs with `data-active`. `clickTab` fails with `the click did not reach the tab` when no click event lands on the tab. |
| `apps/playground/tests/support/formal.ts` | It gives the playground's tests the spec, the setups' reading and the formal modules from one place. |
| `scripts/formal`: `compileModel`, `checkCompiled`, `runModel`, `checkedGraph`, `parseStateGraph`, `stepTable`, `varsMatch` | It compiles a model once through the CLI in a scratch directory under `node_modules/.cache`, so no run writes beside it, checks it with tla-ts's `check` through `checkCompiled`, reads the `dot,actionlabels` dump's variables and its action labels with their parameters, and turns a graph into the steps a page can show, following a model's internal steps until they settle and counting them. |
| `tests/support/graph-replay.ts`: `replayGraph` | It replays each step of a step table on a page, from the state the step before it reached, and compares the page at once and after a settle, the count the page keeps included. |
| `scripts/formal-verification.ts`: `kernelModules`, `modelFilePatterns` | The kernel list that `tests/formal-kernels.test.ts` holds, and the names a model may have. |
| `tests/support/build-packages.ts`, `tests/support/served-app.ts`, `tests/support/solid-diagnostics-check.ts` and `tests/support/solid-diagnostics.ts` | They build the library and the app in production mode before any test and start the built playground once. `solid-diagnostics-check.ts`, a setup file of the node project, holds each test, and what runs between tests, to no Solid development diagnostic through `solid-diagnostics.ts`. |
| `scripts/browser-engines.mjs` | It lists the engines the replay runs on. |
| `vite.config.ts` | It sets the test include globs, the global setup, the node project's setup files, the Solid plugin, and lets a model declare a variable that tla-ts chooses at the start. |
| `tla-ts`, `@ui-sdk/core`, `@ui-sdk/solid`, `solid-js`, `@solidjs/signals`, `@solidjs/web`, `@solidjs/compiler`, `@solidjs/vite-plugin`, `playwright` and `fast-check` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. An SDK upgrade is an assumption to read again: `formal/tabs/step-over.model.ts` restates its roving step, and `tabStopOf` in `formal/tabs/roving-list.ts` restates where it keeps the tab stop, on the tab that has focus while focus is in the list and on the selected tab once focus leaves. |

Last confirmed against commit `e0d871a`. Run `git diff e0d871a -- packages/core/src apps/playground/src/sections apps/playground/tests/support formal/tabs scripts/formal tests/support/graph-replay.ts tests/support/build-packages.ts tests/support/served-app.ts tests/support/solid-diagnostics-check.ts tests/support/solid-diagnostics.ts scripts/formal-verification.ts scripts/browser-engines.mjs vite.config.ts pnpm-workspace.yaml`. If it shows changes to the covered code, read them against the table before you trust a pass. Move the commit forward only after you have confirmed that the table and the checks still describe the code at the new commit.

## Run it

```bash
vp exec tla-ts -noGenerateSpecTE formal/tabs/roving-list.model.ts
vp exec tla-ts -noGenerateSpecTE formal/tabs/step-over.model.ts
vp exec tla-ts -noGenerateSpecTE formal/tabs/controlled-tabs.model.ts
vp test tests/roving-step.model.test.ts apps/playground/tests/tabs.model.test.ts apps/playground/tests/keyboard-table.test.ts tests/formal-kernels.test.ts
vp test apps/playground/tests/tabs-protocol.test.ts apps/playground/tests/tabs.test.ts
```

Each model takes a few seconds: the roving list reaches about 28,600 states, the step over about 4,600 and the controlled list about 600. Each writes its `.tla` and `.cfg` beside itself, which git ignores. The tests compile copies, check them with tla-ts's `check`, dump each graph and replay it; the replay takes a few minutes in three engines. The generated sequences take about thirty seconds with one engine installed. With `CI` set all three engines must be installed.

Read every result with pstack's `/statechart` skill: it gives the shortest path to each rule that breaks, in the view's words, and draws the model when every rule holds.

## The tool and why

tla-ts is the one checker: it compiles each TypeScript model to TLA+ and checks every reachable state, so within its bounds this is a proof, not a sample. The roving list and the controlled list restate the code, since `Tabs` is JSX on Solid and the SDK, so the replay ties them to it: it dumps each graph as `dot,actionlabels`, and for each list the playground renders it takes every state the graph reaches from that list's start, brings a page there by the shortest path in the graph from the state the step before reached, applies each click and key, and compares the page with the graph, at once and again after a settle. A click or key the graph has no step for from a state is one whose guard is false there; the page must show nothing changed. The graph keeps a step that changes only the history variable of the roving list, so a key that changes nothing is a step there too. The step over imports the kernel, so the code is the model there; its replay runs the kernel as JavaScript on every state of the graph, which catches a reading of the code that differs between tla-ts and JavaScript. No proof covers the kernel at every size: tla-ts's prover reads no recursive operator.

No model checker runs on a Solid component or on the SDK, so the generated sequences are not a proof. They keep the long sequences that no graph step takes, and the drive that runs them.

- `tabs-protocol.test.ts` uses fast-check's model-based commands. It generates sequences of clicks and keys, runs each against the built app from a fresh page load, and compares the page with the model after every action. A failing sequence is shrunk to the shortest that still fails. Each run opens the page through `opened(page, url, "hydrated")` in `apps/playground/tests/support/opening.ts`, which opens until `commit` and waits, all within `hydrationTimeout`, 10 s, less than the 30 s test timeout, until an effect of the app has marked `<html>` with `data-hydrated` once the page hydrated, so no step acts on the server's markup before its handlers exist and no read waits behind the script, and then until the document has finished arriving, so a part the server streams after the mark cannot move the page under a click; a page that does not get there fails with `the page did not become ready`. Two pages whose client script hydrates late, one that waits and one that keeps the page busy, run the two sequences that failed in CI as the first run in a cold engine, a page that never hydrates must fail so, and on a page that streams the rest of its document a second after it is marked hydrated the drive must not act before that rest has arrived. `clickTab` in `apps/playground/tests/support/tabs.ts` fails with `the click did not reach the tab` when no click event lands on the tab.

## What a pass covers

- Every state of each model within its bounds: lists of two to four tabs, every disabled set, every flag, and for the controlled list an app that follows or holds, every refusing tab and every value.
- The keyboard table beside `tabsSetups`, which has rows for every list of it and holds as `formal/tabs/roving-list.ts` specifies; the generated check runs the same spec.
- Every click and key from every state of each list of `tabsSetups`, of the `Controlled` list and of the `Held` list, in each engine, with one tab stop, on the focused tab, else the selected tab, else the first enabled one, and in the controlled lists where their model keeps it, the selected tab's panel alone shown, and `data-active` exactly on the tab whose `aria-selected` is `true`; for `Held`, the count of requests the app heard.
- The kernel against tla-ts's reading of it, on every list, starting tab and move of the step-over model.
- `generatedRuns` generated sequences per engine per run, of up to `longestSequence` actions, as `tabs-protocol.test.ts` sets them, each starting from a fresh page load on one list of `tabsSetups`. The lists differ in every fact the model holds: a disabled tab in the middle, at the end and at both ends, vertical and horizontal, left to right and right to left, wrapping and not, selecting on an arrow and not, and able to select none.

## What a pass does not cover

- Where focus goes on a click on a disabled tab and on a click that the `Controlled` list's third tab refuses, which each engine decides. The replay compares the selection or the value there, and reads focus from the page; after a disabled click that leaves focus off the list it starts the list again.
- Home and End from a focused item that is disabled only by `aria-disabled`: the models take focus to rest on enabled tabs, which `Tabs` keeps, since a disabled tab is a disabled button.
- The SDK past the restatement in `formal/tabs/step-over.model.ts`.
- Lists of more than four tabs.
- Random walks from tla-ts's `-simulate`. Long sequences are the generated check's, which runs the same spec.
- The lists the section writes by hand, outside `tabsSetups`, in the generated sequences. Tests of their own in `apps/playground/tests/tabs.test.ts` hold a controlled value, a value the app never changes, and tabs and panels that mount later, and one in `apps/playground/tests/behaviour-seam.test.ts` the arrow keys in a shadow root.
- The Tab key. A test of its own in `apps/playground/tests/tabs.test.ts` holds where it puts focus.
- A click that misses its tab because the page moves under the pointer, beyond a part the server streams after hydration, which the drive waits for. An arrow key the list leaves to the page scrolls the page, in Chromium for up to 155 ms; in fifty repetitions per engine of a click, such a key and a click, no click missed its tab, so the drive does not wait for the page to come to rest, and a miss is caught only by the click's own report.
- The clicks of the tests in `apps/playground/tests/tabs.test.ts`, which do not report a click that misses its tab.
- Which tab is the tab stop while no tab is focused or selected, in the generated sequences. They require one tab stop and do not say which.
- A list whose own direction differs from its tabs', and a list that changes its orientation or direction while the page is open.
- Firefox and WebKit where they are not installed.

## Reading a failure

- **tla-ts reports `Invariant <rule> is violated`, `Action property <rule> is violated` or `Temporal property <rule> was violated`.** The model breaks a rule. Read the result with pstack's `/statechart` skill, which gives the shortest path in words. When the model imports the kernel, the kernel is wrong; when it restates the code, the rule or the restatement is wrong, so read the code before you change either.
- **The keyboard table fails.** A row disagrees with `afterKey` in `formal/tabs/roving-list.ts`, names a list of no setup or starts on a tab its list does not have enabled. Decide from the tabs pattern which is wrong.
- **A replay fails.** Its name is the list, the state, the action and what the model expects, such as `in Account, with Overview selected and focus on Overview, press ArrowRight: with Members selected and focus on Members`. If the page is wrong, it is a bug in the component, the kernel's shell or a change in the SDK; fix it with this test and do not loosen the model. If the page is right, the model is wrong; say what was wrong when you fix it.
- **`<model> has 0 initial states that match the setup, not one`.** The setup no longer fits the model's bounds or its variables, such as a list of five tabs.
- **`the page left the state the last step reached`.** The page changed after the step before was compared, or the step before failed; read that one first.
- **`the app heard each request the model's internal steps deliver, once` fails.** The `Held` app heard a request twice, or none.
- **The kernel and tla-ts's reading of it disagree.** The kernel uses a construct whose meaning differs in TLA+, such as an object spread over an optional key; write it so both read it alike.
- **The generated check fails after `Counterexample`.** It prints the list and the shortest sequence, such as `click the enabled tab at position 1, counted round the list, press ArrowLeft`, and the first observation that disagreed. Replay it by hand in the playground. If the page is right and the spec wrong, fix `formal/tabs/roving-list.ts` and say what was wrong; the models check the same spec. If the page is wrong, it is a bug in the component or a change in the SDK; report it in those words and do not loosen the model.
- **`the click did not reach the tab`.** The press went somewhere else, and the message lists the events the page saw with how far it was scrolled at each. The component was not asked to select anything, so this is a fault of the drive, not of `Tabs`: look for what moved the page under the pointer. A list that moved up between mousedown and mouseup at the same scroll, so that mouseup landed on the next tab or on the root of the `Tabs`, is the shape of late content above it; WebKit does not anchor the scroll, and Firefox did not while a press was held.
- **`the page did not become ready`.** The client script did not mark `<html>` with `data-hydrated`, or the document did not finish arriving, within `hydrationTimeout`, so the drive never acted; the message says which. The message carries every console message and page error the page raised while it opened, which names a script that failed to load or threw.
- **A timeout in `page.goto` or a click.** The server did not start, or the section no longer renders what `tabsSetups` describes.
- To replay one generated failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.
- **`tests/formal-kernels.test.ts` fails.** A kernel names a DOM type, a construct tla-ts refuses, or an export no model calls, a model imports a library source that is not a kernel, or a model's generated files are not in `.gitignore` by name.

## When the change is intended

- A new list of tabs in the playground, or a changed one: change its entry in `tabsSetups` or `controlledSetups`, and give it rows in `keyboardTable`.
- A new fact about a list, such as tabs that close: add it to `TabsSetup`, the spec, the models and `formal/tabs/setups.ts`, add an invariant that says it, and let the replay compare it.
- A new way to change the selection: add an action to the models and a command class to `steps` in the generated check.
- A new behaviour component: add its row to the table of behaviour components, its setups beside the section that renders them, and the checks for it. A list whose items take focus by arrow keys, such as a menu, a listbox or a radio group, describes each setup as a `RovingList` and reuses the spec in `formal/tabs/roving-list.ts`, adding a fact to it only where its pattern differs; anything else gets a spec of its own beside it.
- New pure logic that a model should check: put it in a kernel module beside the component, in tla-ts's subset, list it in `kernelModules`, call it from the component and import it into a model.
- A new model: name it `*.model.ts` under `formal`, give it a view and the setup its chart draws, add the spec and config tla-ts writes beside it to `.gitignore` by name, run it here, and read its result with pstack's `/statechart` skill.
- Upgrading tla-ts, the SDK, Solid, Playwright or fast-check: run the commands above. For the SDK, read its roving step against `sdkStep` in `formal/tabs/step-over.model.ts` again.
- Shell mutation: in `packages/core/src/step-over-disabled.ts` make the `onKeyDown` that `stepOverDisabled` returns return at once, and run `SOLIX_PROPERTY_SEED=-742600836 vp test apps/playground/tests/tabs-protocol.test.ts apps/playground/tests/tabs.model.test.ts`. The models still pass. The replay must fail on every key that points at a disabled tab, such as `in Account, with Overview selected and focus on Overview, press ArrowRight: with Members selected and focus on Members`. The generated check must fail, and so must the replay of `firstRunsThatFailedInCi`, whose own seeds press an arrow towards a disabled tab. Restore the file afterwards.
- Kernel mutation: in `packages/core/src/roving-step.ts` make `walkPast` return `index` without checking that the item there is enabled, and run `vp test tests/roving-step.model.test.ts apps/playground/tests/tabs.model.test.ts`. tla-ts must find `theKeyMovesFocusWhereTheRovingListSays` violated, and the replay must fail on a key that points at two disabled tabs in a row, such as in `Optional`. Restore the file afterwards.
- Controlled mutation: in `packages/core/src/Tabs.tsx` make the `onChange` that `Tabs` gives `createUncontrolled` call nothing, and run `vp test apps/playground/tests/tabs.model.test.ts`. The replay of `Controlled` must fail on the first click on another tab, and that of `Held` on its count of requests. Restore the file afterwards.
