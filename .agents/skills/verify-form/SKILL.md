---
name: verify-form
description: Checks that `createForm` and `createField` in `@osechi/form` agree with a plain model for generated sequences of edits, focus, blurs, validations whose results arrive in any order, resets and flushes, that their props drive native inputs, textareas, selects, checkboxes and radios and a real `<form>` in Chromium, Firefox and WebKit with no Solid diagnostic, that `createFormContext` hands a provider's form to its children, that `createFormActions` reaches exactly the mounted forms of its name, and that `createForm`, `createField`, `createFormContext` and `createFormActions` render on the server without reading a browser resource. Use when a change edits `packages/form`, its tests, or Solid, the Solid plugin, Vitest, Playwright or fast-check.
---

# Verify the form package

## The promise

A form or a field holds what its commands wrote, only its newest validation writes an error, and the elements bound to it show that state after the next flush.

For any sequence of commands with flushes between some of them, `createForm`'s values, errors, touched and dirty state, lists, resets, initialize and watchers agree with a plain model in `packages/form/tests/create-form-model.browser.test.ts`, and so do its errors, `validating`, `submitting` and the values each submit handler is given, for any order in which asynchronous results arrive. `createField`'s value, touched and dirty state, what `onValueChange` heard, its error and `isValidating` agree with a plain model in `packages/form/tests/create-field-model.browser.test.ts` for any sequence of edits, focus, blurs, validations, results, errors set, resets and flushes, with validation on change and on blur each on or off. In both, a validation that a newer one of the same scope or a reset supersedes writes nothing, and in `createField` a new value supersedes one too. `packages/form/tests/create-form-histories.browser.test.ts` mixes in one history what the other models take apart: edits of a field, changes to a list and to a list inside it, debounced and direct validations, submits, resets and results in any order.

Bound with `getInputProps`, a text input, a textarea, a select, a select with `multiple`, a checkbox and a radio group write the form or the field and show what it holds after the next flush, a numeric radio value stays a number and its radio stays checked, and no Solid development diagnostic fires. On a real `<form>`, a click on the submit button and `requestSubmit()` run `onSubmit`'s handler once with the default prevented, a failed submit focuses the invalid control, and the reset button and `form.reset()` restore the initial values in the form and in every control. `getInputNode(path)` returns the element bound through the `ref` of `getInputProps` that is still in the document, the first in document order, for each form apart. `focusInput(path)` focuses that element, or the first control inside it that can take the focus, one marked `data-form-focus` before the others, and for a radio that cannot, the next one of its group. `getField(path)` reads and writes the form at its path, and its `reset()` and `resetTouched()` leave every path beside it as it was.

`createFormField(() => props.onChange)` in an input tells whether, and at which path, the input is bound. For generated writes at related and unrelated paths, its `onExternalWrite` runs once for each write of the form that reaches the field, by `setFieldValue`, `setValues`, `initialize`, `reset`, `resetField` or a list command, also when the value stays the same, never for what the input reports, and once when the input is bound to another field.

`useFormContext()` returns the form of the nearest `FormProvider` and throws outside one. Each command of `createFormActions(name)` reaches every mounted `createForm({ name })` with that name and no other, a form stops listening when its owner is disposed, and a form with no name or no owner listens for nothing. A name with anything but letters, digits and dashes throws.

`createForm`, `createField`, `createFormContext` and `createFormActions` render inside `renderToString` while every browser resource the server test lists throws when read, reads none, and starts no timer: a named form adds its listeners in an effect, which the server never runs.

## The harm when it breaks

A user sees an error for a value they already changed, a control that does not show what the form holds, or a page that crashes on the server.

A stale validation result overwrites a newer one, so a field shows `Required` after it was filled in, or a submit goes through with values no rule passed. A select bound to a list floods the console with Solid diagnostics, an action from another part of the page changes the wrong form or none, a form disposed with its page keeps handling actions, and a named form that reads `window` on the server crashes the server render.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/form/src` | `createForm` and `createField` keep their state in `createStaged` of `internal-staged.ts` and step their validations through `timingAfter` of `internal-timing.ts`, in the newest-wins run that `createRuns` of `internal-runs.ts` gives both. `boundInput` in `internal-input.ts` builds the props both bind an input to, and `createInputNodes` beside it holds the elements `getInputNode` finds. `internal-actions.ts` names the action events, adds and removes a form's listeners, and dispatches an action on `window` from a function typed `BrowserCallback`. |
| `packages/form/tests` | The checks. The model tests draw their sequences with fast-check from the seed in `checks.ts`; `server-render.test.ts` traps the browser resources it lists; `support/harness.ts` mounts each form under a root and fails a test on any Solid development diagnostic. The `.tsx` tests carry type assertions that `vp check` evaluates. |
| `tests/support/properties.ts` | The property runner, `assertProperty`. |
| `tests/support/solid-diagnostics.ts` | It collects Solid's development diagnostics for the harness. |
| `tests/support/primitive-rules` | The shared rules of a logic library, which the rules project runs on `packages/form`, accept a role type the library declares in its own source. |
| `vite.config.ts` | It puts `packages/form/tests/**/*.browser.test.{ts,tsx}` in the browser project, in every installed engine, and the other test files in the node project. |
| `scripts/browser-engines.mjs` | With `CI` set, it requires every engine `OSECHI_ENGINES` names, or every engine when it names none. |
| `solid-js`, `@solidjs/web`, `@solidjs/vite-plugin`, `vite-plus` and `fast-check` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-form --run
```

It runs `vp check`, then every test of `packages/form/tests`: the node tests, the server render, and the browser tests in each installed engine. With `CI` set, every engine must be installed, or the browser project fails as it starts.

## The tool and why

No model checker runs on a Solid store, so the agreement with a model is checked on the real code with generated inputs: fast-check's `fc.commands` draws sequences and `fc.modelRun` or `fc.asyncModelRun` runs them against `createForm` and `createField` under a Solid root, beside a plain model that holds what each command should leave. The timing of validations is a kernel that the model `formal/validation-timing/ValidationTiming.tla.ts` calls and checks. What the DOM and Solid's renderer do is held by browser tests in three engines, and what the server sees by a test that traps every browser global.

## What a pass covers

- For each model test, the generated sequences its `assertProperty` runs per engine, drawn from the fixed seed in `checks.ts`, at the size its `fc.commands` sets, with results of the asynchronous rules arriving in any order.
- The ported tests of the reference's single-field tests and its context type tests.
- `createForm`, `createField`, `createFormContext` and `createFormActions` under `renderToString` with the browser resources trapped.

## What a pass does not cover

- An action called on the server: it needs `window`, and the server test only creates the actions.
- The validators, `schemaResolver`, `FORM_INDEX` and `formRootRule` on the server: the server test renders none of them.
- The kernel's state space: `formal/validation-timing/ValidationTiming.tla.ts` checks the validation timing, and `tests/formal-moves-differential.test.ts` replays the model of validations across a list change, both outside this skill.
- Osechi's input components bound with `getInputProps`: they come later, with the typed fit of the props to each input.
- A user typing with a keyboard: the tests set a control's value and dispatch `input` or `change`, and click with `click()`.
- More than the generated sequences of one run.
- Firefox and WebKit on a machine where only Chromium is installed. CI runs every engine.

## Reading a failure

- **A model test fails with `Counterexample`.** fast-check prints the command sequence. The `expect` message names what disagreed, such as `field.error after the flush` or `the values handleSubmit was given`. Replay the sequence against the code before changing the model.
- **`the form raised a Solid development diagnostic`.** The message names the code, such as `STRICT_READ_UNTRACKED` for a store proxy read outside a tracking scope, or `REACTIVE_WRITE_IN_OWNED_SCOPE` for a write in a component body. Fix the code; do not silence the diagnostic.
- **The server test lists a name, such as `window`.** A member reads that resource while the server renders. Move the read into an effect's apply or a function typed `BrowserCallback` that the server never runs.
- **An actions test sees the old value.** The form did not listen for its name, or stopped listening too early. Check the event names in `internal-actions.ts` against what `createFormActions` dispatches.

## When the change is intended

- A new command or option of `createForm` or `createField`: add it to the model's commands, with the result you intend, before you rerun.
- A deliberate difference from the reference: record it in `packages/form/README.md` beside the behaviour.
- Upgrading Solid, Vitest, Playwright or fast-check: run the command above.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-form --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
