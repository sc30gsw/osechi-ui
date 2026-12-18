---
name: verify-headless-seam
description: Checks the merge order of a part bound to a UI SDK slot, for generated consumer props, component props and slot props and not only the ones a component passes today. Use when a change edits `packages/core/src/headless.ts`, `withConsumerStyle`, how a component calls `bind`, the SDK's version, or Solid, the Solid plugin or fast-check.
---

# Verify the behaviour seam

## The promise

A part bound to a behaviour slot merges the consumer's, the component's and the SDK's props in one fixed order, whatever they hold.

The part gets the consumer's and the styles' props (`styled`, what `createParts` returns for the part), the component's own (`component`, the `own` entry of the map given to `bind`), and the SDK's for the slot. `bindSlot` in `packages/core/src/headless.ts` merges them. The titles of the tests in `packages/core/tests/headless.test.tsx` state each rule of the order: what the SDK is told, the order of handlers and refs, the id, the class, the style, and what the type of `bind` refuses. The owner decided that the SDK's placement properties and custom properties win over a consumer's `style`.

## The harm when it breaks

A consumer's handler, ref, id, class or style on a behaviour component is lost or runs in the wrong order.

A consumer's `onClick` runs after the SDK already selected, or cannot stop it. A ref points at nothing, a label points at an id no element has, or the SDK's class or inline style replaces the look a consumer set. A component binds a part that does not exist, and nothing says so until a user meets an element with no behaviour.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/headless.ts`: `bindSlot`, `createBehaviour`, `Behaviour`, `partId` | `bindSlot(styled, component, slot)` calls `slot` once with the attributes. It reads the names of the handlers each time the part's props are read, so a handler added later is merged too, and returns the same handlers object while the names are unchanged. `createBehaviour` writes the provider's nonce as the `csp-nonce` meta when the head holds none, then wraps the SDK's `usePrimitive`. A slot's `ours` names the attributes whose value the component decides, never the SDK. A behaviour whose `applies` does not hold binds nothing from the SDK. |
| `packages/core/src/parts.ts`: `createParts`, `rootPart` | `createParts` knows nothing of a behaviour. `bind` takes the root's props from `root` and another part's from `part(name)`. |
| `packages/core/src/style-props.ts`: `withConsumerStyle` | `bindSlot` gives it the SDK's style first, ours second, and the SDK's placement and custom properties third. |
| `packages/core/tests/headless.test.tsx` | The check. The tests whose names start `bind takes` or `bind refuses` hold the type of `bind`, which `vp check` evaluates. |
| `packages/core/src/Button.tsx`: `Button` | A `Button` binds the SDK's `button` only while its root is a native `button`, since the SDK gives any other root a role, a tab stop and key activation. |
| `packages/core/tests/button-server.test.tsx`, `packages/core/tests/button-oracle.ts`, `packages/core/tests/button-cases.ts` | The check for `Button` on the server, against an oracle written apart from the component. |
| `apps/playground/tests/behaviour-seam.test.ts` | It holds in a browser what the server renderer cannot show. |
| `apps/playground/tests/support/run-time-writes.ts`: `runTimeWrites` | It reads what the page carries at run time. |
| `tests/support` | It builds the library and the app in production mode before any test, and holds each test to no Solid development diagnostic. |
| `vite.config.ts` | It sets the test include globs, the global setup, the node project's setup files and the Solid plugin. |
| `@ui-sdk/core`, `@ui-sdk/solid`, `solid-js`, `@solidjs/signals`, `@solidjs/web`, `@solidjs/compiler`, `@solidjs/vite-plugin` and `fast-check` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-headless-seam --run
```

It runs `vp check`, which evaluates the type tests, then the three tests, which take about ten seconds with one engine installed.

## The tool and why

No model checker or verifier runs on a Solid component or on the SDK, so this is not a proof. The merge order is a pure function of three objects, so the first test generates the objects and a stand-in for the slot with fast-check and checks the real code. The test against the SDK's tabs slots generates our props and the tab's slot props and checks the same order against the SDK itself, rendered on the server. What `bind` refuses is a fact about a type, so the compiler checks it.

## What a pass covers

- The generated runs of the stand-in test. Each of the three sources may give an id, a ref, a class, a style as an object or a string, attributes and handlers, each handler a plain function or a bound pair that prevents the default or not.
- As many runs against the SDK's `root`, `list`, `tab` and `panel` slots.
- Each shape of the map given to `bind` that the type tests list, inline or held in a constant.
- In each installed engine, a handler given after the first render, the identity of every tab across a click, an arrow key and a later handler, the arrow keys in a shadow root, generated tab ids, and what the page writes at run time after hydration and after one sequence of clicks and keys.

## What a pass does not cover

- Handlers and refs of the generated props in a browser. The stand-in test calls merged handlers with a stand-in event, and the SDK test calls the tab's click handler directly in Node. `behaviour-seam.test.ts` holds one handler given after the first render, and `consumer.e2e.ts` holds each root's ref.
- A ref given after the first render. `bindSlot` reads the refs once, when it binds.
- An SDK slot whose attributes include a style. No tabs slot has one, so the style order and the list of placement properties are checked against the stand-in only. The SDK's dialog and popover write their placement to the element directly, so the list matters for a slot that returns a `style`, such as progress, tree or rating.
- A part repeated inside one component, such as an option rendered from data. `bind` binds each part of its map once, and no component binds one per item.
- The selection of `Tabs`. `.agents/skills/verify-formal-tabs` covers that.
- Firefox and WebKit where they are not installed.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/tabs.md`.

## Reading a failure

- **The stand-in test fails.** fast-check prints the three drawn sources under `Counterexample`. Say which rule broke in the terms of the test titles, for example "a component handler that prevents the default did not stop the SDK's". A failure in `expect(seen)` means the SDK is told something other than attributes.
- **The SDK test fails on a class, a style or a role.** The SDK's slot began to write a class or a style attribute, or its role changed. Read the SDK's release notes before changing `bindSlot`.
- **The SDK test fails on `aria-labelledby`.** The SDK no longer labels the panel by the id it was told. A component's own id reaches the SDK only through `bindSlot`'s attributes.
- **`vp check` fails in `headless.test.tsx` with `Expected: literal boolean`.** The type of `bind` began to take a map it refused, or to refuse one it took. The line names which.
- **The browser test fails on `its own`.** An `aria-controls` or `aria-labelledby` names no element, or more than one. fast-check prints the tab values. A value with a space or a `%` points at `partId`.
- **A probe fails because a component is outside its context.** Check which package instance made the context before changing the component. A context imported from source is not the one a built component reads. Probe the built public API, or keep a test-local miniature and its context in the same test harness.
- To replay one failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.

## When the change is intended

- A new source of props in the order, or a new kind of prop: change `bindSlot`, then the sources and the expectations in the first test, from the rule you intend, before you rerun.
- A new shape of the map given to `bind`, such as a part bound once per item: add it to the type test with the answer you intend.
- Upgrading the SDK, Solid or fast-check: run the check.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-headless-seam --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
