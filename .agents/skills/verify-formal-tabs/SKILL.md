---
name: verify-formal-tabs
description: Model-checks the selection and roving focus of `Tabs` with TLC, on hand-written TLA+, for every list of up to four tabs, every disabled set and every orientation, direction, wrap and activation, proves that the SDK's roving step after the library's step over disabled tabs moves focus where the roving list says, replays every step of each model's state graph against the code that it restates and against the built playground in every engine, and runs generated sequences of clicks and keys from a fresh page load against the same spec, with a drive that waits for hydration, holds back the browser's scroll of a key the list leaves to the page, checks which keys the list prevents, and reports a click that misses its tab. Use when a change edits `Tabs` or another behaviour component, `packages/core/src/roving-step.ts`, `packages/core/src/step-over-disabled.ts`, `packages/core/src/headless.ts`, a model, config, view or chart setup under `formal/tabs`, the setups the playground renders, the graph reader, TLC, Java, the SDK, Solid, the Solid plugin, Playwright or fast-check.
---

# Verify Tabs formally

## The promise

Focus and selection in every list of tabs move the way the tabs pattern says, for every click and key from every state.

The models under `formal/tabs` specify the selection and roving focus of `Tabs`. `formal/tabs/StepOver.tla` restates `stepPastDisabled`, the kernel that `Tabs` calls through `stepOverDisabled`. From every state of the roving list and of the step over, `tests/formal-differential.test.ts` fails on a step that the code, `formal/tabs/roving-list.ts` or the kernel, takes and the graph does not, or the reverse. The browser replay holds the page to the graphs of the roving list and the controlled list. The controlled list has no code beside the page, so the browser replay alone holds it.

For every list of two to four tabs, every set of disabled tabs that leaves one enabled, both orientations, both directions, with or without wrapping, with arrows that select or not, and with a click on the selected tab that deselects it or not:

- Focus and selection rest only on an enabled tab, the list's one tab stop is the tab that has focus while focus is in the list, else the selected tab, else the first enabled one, and where arrows select, a selected tab is the focused one.
- A click, Enter or Space selects the tab, or selects none where the list deselects and the tab was selected. Enter and Space never move focus.
- Tab from a tab leaves the list for the selected tab's panel, or past the list where no tab is selected, and Shift+Tab from that panel comes back to the selected tab.
- An arrow along the orientation, Home or End moves focus to the next enabled tab that way, wrapping where the list wraps, and selects it where arrows select. In a right-to-left list the left and right arrows change places. An arrow across the orientation changes nothing and is left to the browser, while the list prevents the default of an arrow along it, Home and End.
- A click on a disabled tab changes nothing.
- Every row of the keyboard table beside `tabsSetups` holds.

The SDK's own roving step, which `stepPastDisabled` leaves a key to unless the tab it points at first is disabled, moves focus where the roving list says, and is never sent to a disabled tab.

In a controlled list the shown tab is the app's value. Every request is heard by the app, once. An app that holds its value keeps it, whether by ignoring the request or by calling `details.cancel()`, which the model cannot tell apart. An app's value changes only to the tab it was asked for, or to none from its own button. A click on a tab whose own handler refuses it asks for nothing. The tab stop is the tab an arrow focused or whose request the app took, and goes back to the app's value, else the first tab, when a click moves focus to another tab, since the SDK moves the stop only when its store changes, an arrow moves focus or a tab loses focus.

The page agrees with the models step for step, at once and after it settles: every click and key from every state the models reach in each list of tabs the playground renders.

For any sequence of clicks and keys on an instance of a behaviour component that the playground renders, from a fresh page load, what the page shows is what a model of that instance says. The model knows only what a user could know about the instance, and nothing about the code. For `Tabs` it holds two facts, the selected tab and the focused tab, and knows the list's tabs and which are disabled, its orientation, its direction, whether it wraps, whether an arrow selects, and whether a click on the selected tab selects none. After every action of a generated sequence the selected tab, the focused tab and the panel shown are the model's, the list has one tab stop, the tab stop is where `tabStopOf` of the spec puts it, and the tabs that carry `data-active` are exactly the ones whose `aria-selected` is `true`.

| Component | Setups the playground renders | Model | Checks |
| --- | --- | --- | --- |
| `Tabs` | `apps/playground/src/sections/tabs-setups.ts` | `formal/tabs/roving-list.ts`, run on each setup's tab names through `namedLists`, `afterClickByName` and `afterKeyByName` in `apps/playground/tests/support/tabs.ts` | `apps/playground/tests/tabs-protocol.e2e.ts` and `apps/playground/tests/tabs.test.ts` |

## The harm when it breaks

A keyboard or pointer user loses track of the selected tab, or cannot reach a tab.

Focus rests on a tab the user cannot select, an arrow selects a disabled tab or skips an enabled one, a key across the orientation moves the selection, the list has no tab stop, a controlled list shows a value the app does not hold, or a request never reaches the app.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/roving-step.ts`: `stepPastDisabled` | The kernel, a pure function with no DOM. `formal/tabs/StepOver.tla` restates it, and `tests/formal-differential.test.ts` runs the real function on every state of that model. |
| `packages/core/src/step-over-disabled.ts`: `stepOverDisabled` | The DOM shell around the kernel. Its `onKeyDown` runs before the SDK's key handler and prevents the default of a key it handles, so the SDK leaves that key alone. Only the replay on the playground covers it. |
| `packages/core/src/Tabs*.tsx`, `packages/core/src/tabs-context.ts` | `Tabs` gives the SDK the value, the orientation, the loop and automatic or manual activation, puts the shell's `onKeyDown` on the list before the SDK's, deselects on a click on the selected tab where `allowTabDeactivation` is set, and in a controlled list shows `value` and tells `onChange` each request with its details. In an uncontrolled list a `details.cancel()` in `onChange` keeps the selection. |
| `packages/core/src/headless.ts`: `createBehaviour`, `bindSlot` | A component's own handler for an event runs before the SDK's, and the SDK's does not run once the default is prevented. |
| `formal/tabs` | The models, the spec they share, their chart views and the setup each chart draws. `formal/tabs/roving-list.ts` specifies the roving list on indexes, through `afterClick`, `afterKey` and `tabStopOf`, and `formal/tabs/RovingSpec.tla` restates it for the models that extend it. `formal/tabs/RovingList.tla` checks the roving list. `formal/tabs/StepOver.tla` restates the kernel and composes it with the SDK's roving step, restated from the pinned SDK's `moveIndex` and `stepFor`. `formal/tabs/ControlledTabs.tla` restates a controlled list whose app hears each request in a fair step of its own, and where the SDK keeps its tab stop; no rule of the model reads `stop`, and the replay is what holds the page to it. TLC names a step for the operator whose body holds it, so each step of a parameterised action has a wrapper of its own, named for its parameter, such as `click_2` and `press_ArrowLeft`, and the wrapper's body is a conjunction with `TRUE` so that it holds a body. `formal/tabs/setups.ts` reads the playground's setups as the models' variables, for the replay and the views. |
| `apps/playground/src/sections/tabs-setups.ts`, `apps/playground/src/sections/TabsSection.tsx` | The section renders every entry of `tabsSetups` as a set of tabs whose list is named for the entry, with the entry's direction as `dir` and each panel's text from `panelOf`, and the `Controlled` and `Held` lists from `controlledSetups`: their value, whether the app follows `onChange`, and the tab whose own handler refuses a click. `keyboardTable` holds the tabs pattern written by hand, in the tabs' names. |
| `apps/playground/tests/support/tabs.ts`: `namedLists`, `afterClickByName`, `afterKeyByName`, `tabStopByName`, `stateOf`, `stateFrom`, `snapshotOf`, `clickTab`, `keyDefaultDisagreement` | The adapter by which the keyboard table and the generated check run the spec on the tabs' names, and the reader of the page's state. `clickTab` fails with `the click did not reach the tab` when no click event lands on the tab. `keyDefaultDisagreement` holds what `pressKey` returns to the tabs pattern through `isAcross` and `isPress` of the spec. |
| `apps/playground/tests/support/press-key.ts`: `pressKey` | The drive's key. A listener on the window, after every handler of the page, records whether the page prevented the keydown's default, and prevents the default of an arrow, Home or End the page left alone, so the browser never scrolls the page for a key the drive pressed. It never touches Enter or Space, whose default is a button's activation. |
| `apps/playground/tests/support/formal.ts` | It gives the playground's tests the spec, the setups' reading and the formal modules from one place. |
| `scripts/formal`: `runTlc`, `checkedGraph`, `tlcJar`, `parseStateGraph`, `stepTable`, `disagreementsOf`, `varsMatch` | It runs TLC from the release `tlcRelease` pins on a copy of a model, names the rule that breaks, reads the `dot,actionlabels` dump, whose action parameters follow an underscore, and turns a graph into the steps a page can show, following a model's internal steps until they settle. `disagreementsOf` compares a graph with the steps the code gives. |
| `apps/playground/tests/tabs.model.e2e.ts` | It replays each step of a step table on a page, from the state the step before it reached in the same ordered e2e serial group, and compares the page at once and after a settle, the count the page keeps included. |
| `scripts/formal-verification.ts`: `kernelModules`, `kernelReplays`, `modelFilePatterns` | The kernel list and the replays that `tests/formal-kernels.test.ts` holds, and the names a model may have. |
| `tests/support/build-packages.ts`, `tests/support/served-app.ts`, `tests/support/solid-diagnostics-check.ts` and `tests/support/solid-diagnostics.ts` | They build the library and the app in production mode before any test, start the built playground once, and fail a test, or what runs between tests, on any Solid development diagnostic. |
| `scripts/browser-engines.mjs` | It lists the engines the replay runs on. |
| `vite.config.ts` | It sets the test include globs, the global setup, the node project's setup files and the Solid plugin. |
| `@ui-sdk/core`, `@ui-sdk/solid`, `solid-js`, `@solidjs/signals`, `@solidjs/web`, `@solidjs/compiler`, `@solidjs/vite-plugin`, `playwright` and `fast-check` in the catalog in `pnpm-workspace.yaml`, the TLC release that `tlcRelease` pins, and the Java of `.github/workflows/ci.yml` | At the versions they pin. An SDK upgrade is an assumption to read again: `formal/tabs/StepOver.tla` restates its roving step, and `tabStopOf` in `formal/tabs/roving-list.ts` restates where it keeps the tab stop, on the tab that has focus while focus is in the list and on the selected tab once focus leaves. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-formal-tabs --run
```

Each model takes a few seconds under TLC, and the differential test pins the number of states each reaches. TLC needs a Java of at least the `minimumJava` of `scripts/formal/tlc.ts` on the path, or in `JAVA`. The first run fetches the pinned release into `node_modules/.cache`, or reads `TLA2TOOLS`. The replay takes a few minutes in three engines. The generated sequences take about thirty seconds with one engine installed. With `CI` set all three engines must be installed.

Read every result with pstack's `/statechart` skill: it gives the shortest path to each rule that breaks, in the view's words, and draws the model when every rule holds.

## The tool and why

TLC checks every reachable state of a hand-written model, so within its bounds this is a proof, not a sample. The differential compares each step by label and next state. Edges are compared by the label that names the parameter, since a state reached by two different actions would hide a step that is missing from one. The browser replay takes, for each list the playground renders, every state the graph reaches from that list's start, brings a page there by the shortest path in the graph from the state the step before reached, applies each click and key, and compares the page with the graph, at once and again after a settle. A click or key the graph has no step for from a state is one whose guard is false there; the page must show nothing changed. The graph keeps a step that changes only the history variable of the roving list, so a key that changes nothing is a step there too. No proof covers the models at every size: TLC checks the bound.

No model checker runs on a Solid component or on the SDK, so the generated sequences are not a proof. They keep the long sequences that no graph step takes, and the drive that runs them.

The drive holds back the browser's own scroll of a key. A key the list leaves to the browser, an arrow across a horizontal list, scrolls the page smoothly for up to about 200 ms. A click the drive sent while it ran went down on its tab and up on whatever the scroll brought under the pointer, which is how CI's runs on #50 and #57 failed. The generated check, the key check and the replay hold what `pressKey` records to the contract the library and the SDK keep: an arrow along the list, Home and End prevented, an arrow across it left to the browser. The tabs pattern defines the keys along the list, makes Home and End optional, and says nothing of the arrows across it. The key check presses a generated key in a generated list at the top, halfway down or at the bottom of the page, or at the list (in view on a page as wide as its viewport; scrolled sideways to the middle, with the list out of view, on a page three times wider), and requires that nothing on the page, the viewport or an element that scrolls, moves for 400 ms after `pressKey` returns. The check with a moving page scrolls the page by up to 120 px at the mousemove, mousedown or mouseup of a generated click and requires that the click reaches its tab, and the page then agrees with the model, or fails with `the click did not reach the tab` after a move it made, and starts again from a fresh page.

- `tabs-protocol.e2e.ts` uses fast-check's model-based commands. It runs each generated sequence of clicks and keys against the built app from a fresh page load, compares the page with the model after every action, and shrinks a failing sequence to the shortest that still fails. Each run opens the page through `opened(page, url, "hydrated")` in `apps/playground/tests/support/opening.ts`. It waits, within `hydrationTimeout`, until the app has marked `<html>` with `data-hydrated` and the document has finished arriving, so no step acts on the server's markup before its handlers exist and no part the server streams later moves the page under a click. Pages that hydrate late, never hydrate or stream the rest of their document after the mark hold the drive to that wait.

## What a pass covers

- Every state of each model within its bounds: lists of two to four tabs, every disabled set, every flag, and for the controlled list an app that follows or holds, every refusing tab and every value.
- The keyboard table beside `tabsSetups`, which has rows for every list of it and holds as `formal/tabs/roving-list.ts` specifies; the generated check runs the same spec.
- Every click and key from every state of each list of `tabsSetups`, of the `Controlled` list and of the `Held` list, in each engine. For `Held`, the count of requests the app heard too.
- The code against each model: every step of the roving list and the kernel, from every state of its model.
- `generatedRuns` generated sequences per engine per run, of up to `longestSequence` actions, as `tabs-protocol.e2e.ts` sets them, each starting from a fresh page load on one list of `tabsSetups`. The lists differ in every fact the model holds: a disabled tab in the middle, at the end and at both ends, vertical and horizontal, left to right and right to left, wrapping and not, selecting on an arrow and not, and able to select none.

## What a pass does not cover

- Where focus goes on a click on a disabled tab and on a click that the `Controlled` list's third tab refuses, which each engine decides. The replay compares the selection or the value there, and on the refused click the tab stop too, and reads focus from the page; after a disabled click that leaves focus off the list it starts the list again.
- A list in which every tab is disabled.
- A key on the page from a focused tab that is disabled only by `aria-disabled`. The step-over model checks the kernel from every starting tab, disabled or not, but the roving list and the replay take focus to rest on enabled tabs, which `Tabs` keeps, since a disabled tab is a disabled button.
- The SDK past the restatement in `formal/tabs/StepOver.tla`.
- Lists of more than four tabs.
- Random walks from TLC's `-simulate`. Long sequences are the generated check's, which runs the same spec.
- The lists the section writes by hand, outside `tabsSetups`, in the generated sequences. Tests of their own in `apps/playground/tests/tabs.test.ts` hold a controlled value, a value the app never changes, and tabs and panels that mount later, and one in `apps/playground/tests/behaviour-seam.test.ts` the arrow keys in a shadow root.
- Which element Tab focuses past a list with no selected tab, and Shift+Tab from anywhere but the selected tab's panel.
- A click that misses its tab because something other than a key the drive pressed, or a part the server streams after hydration, moves the page under the pointer. The drive prevents the one and waits for the other; anything else is caught only by the click's own report, which the check with a moving page holds.
- What the browser's scroll of a key across the list looks like to a user: the drive prevents it, so no check sees it. The key check only requires that the list leaves that key to the browser.
- The clicks of the tests in `apps/playground/tests/tabs.test.ts`, which do not report a click that misses its tab.
- A list whose own direction differs from its tabs', and a list that changes its orientation or direction while the page is open.
- Firefox and WebKit where they are not installed.

## Reading a failure

- **TLC reports `Invariant <rule> is violated`, `Action property <rule> is violated` or `Temporal property <rule> was violated`.** The model breaks a rule. Read the result with pstack's `/statechart` skill, which gives the shortest path in words. The model restates the code, so the rule or the restatement is wrong: read the code before you change either.
- **The keyboard table fails.** A row disagrees with `afterKey` in `formal/tabs/roving-list.ts`, names a list of no setup or starts on a tab its list does not have enabled. Decide from the tabs pattern which is wrong.
- **A replay fails.** Its name is the list, the state, the action and what the model expects, such as `in Account, with Overview selected and focus on Overview, press ArrowRight: with Members selected and focus on Members`. If the page is wrong, it is a bug in the component, the kernel's shell or a change in the SDK; fix it with this test and do not loosen the model. If the page is right, the model is wrong; say what was wrong when you fix it.
- **`<model> has 0 initial states that match the setup, not one`.** The setup no longer fits the model's bounds or its variables, such as a list of five tabs.
- **`the page left the state the last step reached`.** The page changed after the step before was compared, or the step before failed; read that one first.
- **`the app heard each request the model's internal steps deliver, once` fails.** The `Held` app heard a request twice, or none.
- **`tests/formal-differential.test.ts` reports a state where the code alone takes a step, or the model alone does.** The model and the code disagree from that state, and the message names the state and each step. Read both: if the code is right, fix the model and say what was wrong; if the model is right, it is a bug in the code or its spec file.
- **The generated check fails after `Counterexample`.** It prints the list and the shortest sequence, such as `click the enabled tab at position 1, counted round the list, press ArrowLeft`, and the first observation that disagreed. Replay it by hand in the playground. If the page is right and the spec wrong, fix `formal/tabs/roving-list.ts` and say what was wrong; the models check the same spec. If the page is wrong, it is a bug in the component or a change in the SDK; report it in those words and do not loosen the model.
- **`the click did not reach the tab`.** The press went somewhere else, and the message lists the events the page saw with how far it was scrolled at each. The component was not asked to select anything, so this is a fault of the drive, not of `Tabs`: look for what moved the page under the pointer. A list that moved up between mousedown and mouseup at the same scroll, so that mouseup landed on the next tab or on the root of the `Tabs`, is the shape of late content above it; WebKit does not anchor the scroll, and Firefox did not while a press was held. A scroll that differs between mousedown and mouseup is a scroll still running, such as the smooth scroll of a key the page left to the browser: read `pressKey`, which should have prevented it.
- **`the list prevented the default of …, a key across it` or `the list left …, a key along it, to the browser`.** `Tabs`, the SDK's roving focus or the library's step over disabled tabs prevents a key the tabs pattern leaves to the browser, or leaves one it handles. Read the handler that ran for the key; the step over prevents only a key it handles.
- **`… never reached the window as a keydown`.** A handler of the page stopped the keydown's propagation, or focus was in another frame, so `pressKey` cannot tell what the page did with the key.
- **`the page went on scrolling`** in the key check. Something scrolled after `pressKey` returned; the message names what moved and from where. If it is the page after an arrow, Home or End, `pressKey` did not prevent the key.
- **`the page did not become ready`.** The client script did not mark `<html>` with `data-hydrated`, or the document did not finish arriving, within `hydrationTimeout`, so the drive never acted; the message says which. The message carries every console message and page error the page raised while it opened, which names a script that failed to load or threw.
- **A timeout in `page.goto` or a click.** The server did not start, or the section no longer renders what `tabsSetups` describes.
- To replay one generated failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.
- **`tests/formal-kernels.test.ts` fails.** A kernel exports a value no differential replay calls, a replay imports a library source that is not a kernel, or git ignores a model or its config.

## When the change is intended

- A new list of tabs in the playground, or a changed one: change its entry in `tabsSetups` or `controlledSetups`, and give it rows in `keyboardTable`.
- A new fact about a list, such as tabs that close: add it to `TabsSetup`, the spec, the models and `formal/tabs/setups.ts`, add an invariant that says it, and let the replay compare it.
- A new way to change the selection: add an action to the models and a command class to `steps` in the generated check.
- A new behaviour component: add its row to the table of behaviour components, its setups beside the section that renders them, and the checks for it. A list whose items take focus by arrow keys, such as a menu, a listbox or a radio group, describes each setup as a `RovingList` and reuses the spec in `formal/tabs/roving-list.ts`, adding a fact to it only where its pattern differs; anything else gets a spec of its own beside it.
- New pure logic that a model should check: put it in a kernel module as the `tla-model-specification` row of `AGENTS.md` says, and restate it in the model.
- A new model: write `<Name>.tla` and `<Name>.cfg` under `formal`, name each step of a parameterised action for its parameter as the others do, give it a view and the setup its chart draws, pin the number of states it reaches in `tests/formal-differential.test.ts`, and where code beside the page does what it restates, add that code's replay to `tests/support/formal-successors.ts` with its test, run it here, and read its result with pstack's `/statechart` skill.
- Upgrading TLC, the SDK, Solid, Playwright or fast-check: for TLC, change `tlcRelease` in `scripts/formal/tlc.ts` to the newest release the one-day rule allows with the SHA-256 of its `tla2tools.jar`, and run the commands above. For the SDK, read its roving step against `SdkMoveIndex` in `formal/tabs/StepOver.tla` again.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-formal-tabs --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
