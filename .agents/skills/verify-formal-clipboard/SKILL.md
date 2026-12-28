---
name: verify-formal-clipboard
description: Model-checks with TLC, on a hand-written TLA+ model, what createClipboard shows as up to three copies are asked for, land or are refused in any order, the timeout ends and a reset comes, replays every step of the model's state graph against the kernel in packages/primitives/src/internal-clipboard-decisions.ts that createClipboard calls, and against the primitive itself in the browser project. Use when a change edits createClipboard, packages/primitives/src/internal-clipboard-decisions.ts, formal/clipboard, tests/formal-clipboard-differential.test.ts, tests/support/formal-clipboard-successors.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal clipboard

## The promise

`createClipboard` shows the result of the latest copy and of no other. A copy that lands or fails after a newer one was asked for, or after a reset, changes nothing. `copied` ends with its timeout, and an error stays until a copy settles or a reset comes.

`formal/clipboard/Clipboard.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Clipboard.cfg`. The model restates the kernel in `packages/primitives/src/internal-clipboard-decisions.ts`, through which `createClipboard` decides what it shows. `tests/formal-clipboard-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. `packages/primitives/tests/create-clipboard.browser.test.ts` ties the model to the primitive: it takes every step from every state in a page whose `writeText` the test settles, and compares `copied` and `error`.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/primitives/src/internal-clipboard-decisions.ts`: `copyAfter` | The pure kernel that decides what shows after a copy, its result, the timeout and a reset. |
| `packages/primitives/src/create-clipboard.ts`: `createClipboard` | The primitive that steps the kernel, which the browser replay drives. |
| `formal/clipboard` | The model `Clipboard.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-clipboard-differential.test.ts`, `tests/support/formal-clipboard-successors.ts` | The kernel replay, and the number of states pinned, 53. |
| `packages/primitives/tests/create-clipboard.browser.test.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-clipboard
```

## What holds

- Only the latest copy changes what shows, and its result always does.
- Nothing shows after a reset until a new copy settles.
- An error ends only by a copy that settles or by a reset, never by the timeout.

## Assumptions

- tla-ts, a port of TLC, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- `writeText` and `write` settle each copy at most once, as a promise does. A `write` that throws at once is a refusal right after the ask.

## What this does not check

- That a copy that lands starts the timeout again, that `timeout` is read then, a page with no clipboard, and what happens once the owner is disposed, which the contracts of `verify-primitives` hold.
- Which data a copy takes and `supported`, which the spec of `createClipboard` holds.
- The browser's own clipboard. `apps/playground/tests/browser-requests.e2e.ts` writes a text and a picture to it by a click and pastes each back.
