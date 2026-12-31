---
name: verify-formal-validation-timing
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/form/src/internal-timing.ts, a form's validation timing, with a debounce or none, results that arrive in any order, and a submit whose handler runs only for a valid current result, and on a second, hand-written TLA+ model the validations in flight across a list change, whose every step it replays against internal-timing.ts and internal-lists.ts, the kernels that createForm and createField call. Use when a change edits packages/form/src/internal-timing.ts, packages/form/src/internal-lists.ts, createForm, createField, formal/validation-timing, formal/validation-moves, tests/formal-moves-differential.test.ts or tests/support/formal-moves-successors.ts.
---

# Verify formal validation timing

## The promise

A form or a field holds only its newest validation. A result that a newer run or a reset superseded writes nothing. A submit decides on the newest validation of the form: its handler runs only when that one is valid and still current. The model has no step in which a validation throws or rejects, and there the code does otherwise: after a direct `validate()` that throws at once, the waiting submit decides on its own result, and `form.errors` stays as it is. `submitting` stays true while any submit is in flight. A list change moves what is in flight with its rows, so a result writes only on a row it judged.

`formal/validation-timing/ValidationTiming.tla.ts` is the model of that timing for a form validation, a field validation and a submit, started up to three times, with and without a debounce. Its steps call the kernel in `packages/form/src/internal-timing.ts`, which `createForm` and `createField` call for each start, settle, debounce, reset and submit, so tla-ts checks the model's rules on the code that ships, over 5468 states. Among the rules is that a stale result never writes.

`formal/validation-moves/ValidationMoves.tla` specifies what `insertListItem`, `removeListItem`, `reorderListItem` and `replaceListItem` do to a form validation, a field validation and a debounced one that are in flight. A replaced row is a new row. TLC checks every rule of `ValidationMoves.cfg` over 19066 states: two rows that become at most three by two list changes, and two runs, or one of each already spent. The model restates `internal-timing.ts` and `internal-lists.ts`, and `tests/formal-moves-differential.test.ts` ties them: from every state TLC reaches, the steps the kernels give are the steps the model takes.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/form/src/internal-timing.ts`: `idleTiming`, `timingAfter` | The kernel `createForm` and `createField` call for each start, settle, wait, fire, move, reset and submit. |
| `packages/form/src/internal-lists.ts`: `followRows`, `unjudgedRow`, `landedErrors`, `moveListKeys`, `changeListAt`, `slotsAfter` | Where a list change sends each value, each settled error and each path in flight, and which errors a form result keeps. |
| `packages/form/src/create-form.ts`: `createForm`, `packages/form/src/create-field.ts`: `createField` | Each steps its validations through the kernel. No check of this skill runs them: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/validation-timing` | The model `ValidationTiming.tla.ts`, its chart setup `ValidationTiming.chart.ts` and its view `ValidationTiming.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `formal/validation-moves` | The model `ValidationMoves.tla` with its `.cfg`, its chart setup `ValidationMoves.chart.ts` and its view `ValidationMoves.view.ts`. |
| `tests/formal-moves-differential.test.ts`, `tests/support/formal-moves-successors.ts` | The replay of the moves model, and the number of states pinned, 19066. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-validation-timing
```

When `internal-timing.ts` or its model changes, run `node scripts/check-model-guards.ts formal/validation-timing/ValidationTiming.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Only the newest run of the form or of a field writes.
- An older `validate()` is answered by the newest form validation. One from before a reset waits for its own rule, and is then answered by the newest form validation since the reset, or by its own result when there is none. `anAnswerLandsOnlyOnceTheRunItWaitsForHasSettled` holds that no validation is answered before the run it waits for has settled.
- A reset supersedes every validation in flight and drops every submit in flight, so `submitting` is false at once and the end of a dropped submit changes nothing.
- A submit's handler runs only when its validation is valid and current.
- A submit whose validation a direct `validate()` supersedes waits for the newer one. In the model it ends only once a current result decides it, a newer submit takes its place, or a reset drops it. When the newer validation throws at once, which the model leaves out, the submit goes on with its own result, though that one is no longer current.
- `submitting` holds while any submit is in flight, and returns to false.
- After a list change, a result writes only on a row it judged, and nothing for a removed or replaced row.
- A form result keeps the errors of a row inserted or replaced while it ran.
- A debounced validation waits on the row it was set for. While it waits, no validation of that field is in flight and no result of an earlier one is shown.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The model has no values. `packages/form/tests/create-form-submit.browser.test.tsx` holds that `onSubmit` gives the values it validated, and `verify-form` holds `createForm` with timers.

## What this does not check

- A validation that starts between the moment one settles and the moment an older caller gets its answer: the model answers both in one step. The older caller then gets the newest result, which `packages/form/tests/create-form-async.browser.test.ts` checks for `validate()` and `packages/form/tests/create-form-submit.browser.test.tsx` for a submit.
- A validation that throws at once or rejects: the model has no such step. `packages/form/tests/create-form-submit.browser.test.tsx` checks what the waiting submit, a second submit and the older validations then do.
- Generated sequences of edits, blurs and flushes, which `verify-form` checks.
- The values a submit hands over, which the submit browser test checks.
- Which callers `createAnswers` in `packages/form/src/internal-submissions.ts` moves to a newer validation. The timing model writes that step itself, and the kernel holds no callers. `packages/form/tests/create-form-async.browser.test.ts` checks it for older validations and across a reset, and `packages/form/tests/create-form-submit.browser.test.tsx` for a submit, a handler that throws or validates again, a rule that validates and a rule that throws at once.
- How `createForm` and `createRuns` compose several list changes and stop the run of a removed row, which `packages/form/tests/create-form-list-validation.browser.test.ts` checks.
- A validation of the list itself, or of what holds it, whose run in flight a list change drops and whose wait it keeps. `packages/form/tests/create-form-list-validation.browser.test.ts` checks it.
- A list inside a list, and a list changed by `setValues` or `setFieldValue`.
