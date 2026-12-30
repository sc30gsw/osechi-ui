---
name: verify-formal-storage
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/primitives/src/internal-storage-decisions.ts, what two hooks of one page and one of another tab show and store for one storage key as each starts, settles on what is stored or stores its default, sets, sets undefined, removes and hears of a change, and as code with no hook writes and removes it, with the storage refused or not, and replays each step that changes what one page sees against createLocalStorage in the browser project. Use when a change edits createLocalStorage, createSessionStorage, writeLocalStorageValue, writeSessionStorageValue, removeLocalStorageValue, removeSessionStorageValue, packages/primitives/src/internal-storage.ts, packages/primitives/src/internal-storage-decisions.ts, formal/storage, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal storage

## The promise

Every hook that follows a key shows what the storage holds, once no change is still on its way to its tab. A change by one hook reaches the others of its page before the call returns, also where the browser refuses the storage, and so does a write or a removal with no hook. A hook stores its default where there is no entry, what is set through it, and nothing it heard, so a removal stays a removal and two tabs never answer each other.

`formal/storage/Storage.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/primitives/src/internal-storage-decisions.ts`, so tla-ts checks the model's rules on the code that ships. `packages/primitives/tests/create-local-storage.browser.test.ts` ties the model to the primitive with real hooks, the real storage and a frame that stands in for the other tab.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-storage-decisions.ts`: `storageStep` | The pure kernel that decides what a hook holds, whether it owes the storage its value, and what it stores. |
| `packages/primitives/src/internal-storage.ts`: `createStorage`, `writeStorage`, `removeStorage` | What stores, tells the page's other hooks and hears of a change, which the browser replay drives through `createLocalStorage`. |
| `packages/primitives/src/create-local-storage.ts`, `packages/primitives/src/create-session-storage.ts` | The two primitives over `createStorage`. |
| `formal/storage` | The model `Storage.tla.ts`, its chart setup and its view. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/primitives/tests/create-local-storage.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay, from each setup of the model. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-storage
```

When the kernel or the model changes, run `node scripts/check-model-guards.ts formal/storage/Storage.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- With the storage allowed and something stored, every hook that follows shows it, but in a tab a change is still on its way to.
- A hook that has settled and has a default is never empty.
- A value set by one hook of a page is shown by every other one of the page that follows, with the storage refused too.
- A hook that settles takes what is stored by then, not what it started with, so it never puts an older value back.
- A hook that settles where nothing is stored, with no default, stores nothing and tells no other hook.
- Hearing of a change stores nothing. A hook that heard of a removal before it stored its default stores it no more.
- A refused storage never changes.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- A tab that hears of a change reads the storage again, so several changes on their way count as one. The model keeps which tabs have yet to hear, not what they are told.
- Reading the storage gives the last value any tab stored. Engines keep a copy per process, and bring it up to date with the `storage` event.

## What this does not check

- A hook whose key changes, a codec, a stored text that is not JSON, a quota that refuses one write and takes the next, and `localStorage.clear()`. The entries of `packages/primitives/spec/storage-checks.ts` hold those.
- A hook that starts after another hook set a value the storage refused, because it is blocked or missing or because that value had no room. It starts from what the storage holds or its default and tells the others, so the value set before is lost.
- An option that is still loading, and a change of key that Solid holds back for async work. A hook of the model has one key and hears every change from its start on, so the model says nothing of how long `createStorage` keeps what it holds for a key. The `loading` and `key.held` entries of `packages/primitives/spec/storage-checks.ts`, the listener count in `packages/primitives/tests/internal-storage.browser.test.ts` and the two components that set as the page hydrates in `apps/playground/tests/primitives-hydration.e2e.ts` hold those.
- Two real tabs in two processes. The replay and `apps/playground/tests/storage-hooks.e2e.ts` use a frame of the page, which hears of a change through the same `storage` event.
