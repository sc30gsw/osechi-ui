---
name: verify-formal-dropzone
description: Model-checks with TLC, on a hand-written TLA+ model, what a dropzone shows and which drop reaches onDrop while drags, drops, pastes and picks each read files that arrive in any order, its file dialog opens and closes, and it is disabled and enabled, replays every step of the model's state graph against the kernel in packages/dropzone/src/internal-dropzone-states.ts that createDropzone calls, and against a real element in the browser project. Use when a change edits packages/dropzone/src/internal-dropzone.ts, packages/dropzone/src/internal-dropzone-states.ts, formal/dropzone, tests/formal-dropzone-differential.test.ts, tests/support/formal-dropzone-successors.ts, packages/dropzone/tests/support/harness.tsx, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal dropzone

## The promise

A dropzone shows accept or reject only while a drag is over it, never while its file dialog is open or it is disabled. Files are read after the event that brought them, so reads can end in any order. Only the last drop, paste or pick reaches `onDrop`, and one that fails or is overtaken calls nothing. A drag whose files arrive after it left shows nothing.

`formal/dropzone/Dropzone.tla` is the hand-written TLA+ specification of that behaviour. TLC checks every rule of `Dropzone.cfg`. The model restates the kernel in `packages/dropzone/src/internal-dropzone-states.ts`. `tests/formal-dropzone-differential.test.ts` ties the two: from every state TLC reaches, the state the kernel gives for each step is the one the model takes. `packages/dropzone/tests/internal-dropzone-model.browser.test.tsx` ties the model to `createDropzone` on a real element.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dropzone/src/internal-dropzone-states.ts`: `statesAfter`, `shownWhile` | The pure kernel that decides what shows, and which read counts. |
| `packages/dropzone/src/internal-dropzone.ts`: `createDropzone` | The handlers that step the kernel, which the browser replay drives. |
| `formal/dropzone` | The model `Dropzone.tla` with its `.cfg`, its chart setup and its view. |
| `tests/formal-dropzone-differential.test.ts`, `tests/support/formal-dropzone-successors.ts` | The kernel replay, and the number of states pinned, 288. |
| `packages/dropzone/tests/internal-dropzone-model.browser.test.tsx`, `packages/dropzone/tests/support/harness.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-dropzone
```

## What holds

- A verdict shows only while a drag is over the dropzone.
- A disabled dropzone and one with its dialog open show nothing.
- The last drop, paste or pick is the only one whose files reach the callbacks.
- A read of a drag that ends late changes no verdict.
- A drag or a drop under an open dialog starts no read.

## Assumptions

- TLC and Java as `scripts/formal/tlc.ts` pins them.
- Two reads at a time stand for any number: each new one overtakes the one before it.
- The replay makes its own drag, paste and input events, so it holds what the handlers do with them, not which events an engine sends.

## What this does not check

- Which files pass, which `packages/dropzone/tests/internal-file-rules.test.ts` and `internal-accept.test.ts` hold, and how folders are read, which `internal-read-files.browser.test.ts` holds.
- A drag that moves between elements inside the dropzone, and a dropzone that leaves the page, which `internal-dropzone.browser.test.tsx` holds.
