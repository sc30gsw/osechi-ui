---
name: verify-formal-storage
description: Model-checks with TLC, on a hand-written TLA+ model, what two hooks of one page and one of another tab show and store for one storage key as each starts, stores what it started with, sets, sets undefined, removes and hears of a change, with the storage refused or not, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-storage-decisions.ts that createLocalStorage and createSessionStorage call, and against createLocalStorage itself in the browser project. Use when a change edits createLocalStorage, createSessionStorage, packages/primitives/src/internal-storage.ts, packages/primitives/src/internal-storage-decisions.ts, formal/storage, tests/formal-storage-differential.test.ts, tests/support/formal-storage-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal storage

## The promise

Every hook that follows a key shows what the storage holds, once no change is still on its way to its tab. A change by one hook reaches the others of its page before the call returns, also where the browser refuses the storage. A hook stores only what it started with, what is set through it, and nothing it heard, so a removal stays a removal and two tabs never answer each other.

`formal/storage/Storage.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Storage.cfg`. The model restates the kernel in `packages/primitives/src/internal-storage-decisions.ts`. `tests/formal-storage-differential.test.ts` ties the two: from every state TLC reaches, the step the kernel gives is the one the model takes. `packages/primitives/tests/create-local-storage.browser.test.ts` ties the model to the primitive with real hooks, the real storage and a frame that stands in for the other tab.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-storage-decisions.ts`: `storageStep` | The pure kernel that decides what a hook holds, whether it owes the storage its value, and what it stores. |
| `packages/primitives/src/internal-storage.ts`: `createStorage` | What stores, tells the page's other hooks and hears of a change, which the browser replay drives through `createLocalStorage`. |
| `packages/primitives/src/create-local-storage.ts`, `packages/primitives/src/create-session-storage.ts` | The two primitives over `createStorage`. |
| `formal/storage` | The model `Storage.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-storage-differential.test.ts`, `tests/support/formal-storage-successors.ts` | The kernel replay, and the number of states pinned, 2755. |
| `packages/primitives/tests/create-local-storage.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay, from each setup of the model. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-storage
```

## What holds

- With the storage allowed and something stored, every hook that follows shows it, but in a tab a change is still on its way to.
- A hook with a default is never empty.
- A value set by one hook of a page is shown by every other one of the page that follows, with the storage refused too.
- Hearing of a change stores nothing. A hook that heard of a removal before it stored its default stores it no more.
- A refused storage never changes.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- A tab that hears of a change reads the storage again, so several changes on their way count as one. The model keeps which tabs have yet to hear, not what they are told.
- Reading the storage gives the last value any tab stored. Engines keep a copy per process, and bring it up to date with the `storage` event.

## What this does not check

- A hook whose key changes, a codec, a stored text that is not JSON, a quota that refuses one write and takes the next, and `localStorage.clear()`. The entries of `packages/primitives/spec/storage-checks.ts` hold those.
- A hook that starts on a page whose storage is refused after another hook set a value there. It starts from its own default and tells the others, so the value set before is lost.
- Two real tabs in two processes. `apps/playground/tests/storage-hooks.e2e.ts` opens a second tab.
