---
name: verify-formal-dropzone
description: Model-checks with tla-ts, on models in TypeScript that call the product's code, what a dropzone shows and which drop reaches onDrop while drags, drops, pastes and picks each read files that arrive in any order, its file dialog opens and closes, and it is disabled and enabled, replays every step of the model's state graph against a real element in the browser project, and, on a second model, when a full-screen dropzone covers the page as files or text are dragged over it. Use when a change edits packages/dropzone/src/internal-dropzone.ts, packages/dropzone/src/internal-full-screen.ts, packages/dropzone/src/internal-drag-targets.ts, packages/dropzone/src/internal-dropzone-states.ts, formal/dropzone, packages/dropzone/tests/support/harness.tsx, tests/support/file-events.ts, packages/primitives/tests/support/model-graph.ts or tests/support/state-graph-command.ts.
---

# Verify formal dropzone

## The promise

A dropzone shows accept or reject only while a drag is over it, never while its file dialog is open or it is disabled. Files are read after the event that brought them, so reads can end in any order. Only the last drop, paste or pick reaches `onDrop`, and one that fails or is overtaken calls nothing. A drag whose files arrive after it left shows nothing.

`formal/dropzone/Dropzone.tla.ts` is the model of that behaviour. Its steps call the kernel in `packages/dropzone/src/internal-dropzone-states.ts`, so tla-ts checks the model's rules on the code that ships. `packages/dropzone/tests/internal-dropzone-model.browser.test.tsx` ties the model to `createDropzone` on a real element.

A full-screen dropzone covers the page exactly while files that came onto the page after it was turned on are dragged over it. Text never shows it, and an element removed under the pointer does not keep it there. `formal/dropzone/DropzoneFullScreen.tla.ts` specifies that. It calls `targetsAfter` in `packages/dropzone/src/internal-drag-targets.ts`, which `createDropzone` also calls to tell a drag that leaves from one that moves between the elements inside.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/dropzone/src/internal-dropzone-states.ts`: `statesAfter`, `shownWhile` | The pure kernel that decides what shows, and which read counts. |
| `packages/dropzone/src/internal-dropzone.ts`: `createDropzone` | The handlers that step the kernel, which the browser replay drives. |
| `packages/dropzone/src/internal-drag-targets.ts`: `targetsAfter` | The pure kernel that holds the elements a drag has entered and not left. |
| `packages/dropzone/src/internal-full-screen.ts`: `createFilesOverPage` | The page's listeners, which the second browser replay drives. |
| `formal/dropzone` | The models `Dropzone.tla.ts` and `DropzoneFullScreen.tla.ts`, each with its chart setup and its view. |
| `packages/dropzone/tests/internal-full-screen-model.browser.test.tsx` | The browser replay of the second model. |
| `scripts/check-model.ts` | The command that checks each rule, and that each model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/dropzone/tests/internal-dropzone-model.browser.test.tsx`, `packages/dropzone/tests/support/harness.tsx`, `tests/support/file-events.ts`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-dropzone
```

When a kernel or a model changes, run `node scripts/check-model-guards.ts formal/dropzone/Dropzone.tla.ts` and `node scripts/check-model-guards.ts formal/dropzone/DropzoneFullScreen.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- A verdict shows only while a drag is over the dropzone.
- A disabled dropzone and one with its dialog open show nothing.
- The last drop, paste or pick is the only one whose files reach the callbacks.
- A read of a drag that ends late changes no verdict.
- A drag or a drop under an open dialog starts no read.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Two reads at a time stand for any number: each new one overtakes the one before it.
- The replay makes its own drag, paste and input events, so it holds what the handlers do with them, not which events an engine sends.

## What this does not check

- Which files pass, which `packages/dropzone/tests/internal-file-rules.test.ts` and `internal-accept.test.ts` hold, and how folders are read, which `internal-read-files.browser.test.ts` holds.
- A drag that moves between elements inside the dropzone, and a dropzone that leaves the page, which `internal-dropzone.browser.test.tsx` holds.
