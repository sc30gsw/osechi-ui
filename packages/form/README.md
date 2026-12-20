# @osechi/form

Form state and validation for Solid 2.0: `createForm`, `createField`, `createFormContext`, `createFormActions`, the validators, `schemaResolver`, `formRootRule` and `FORM_INDEX`. `createForm` validates synchronously or asynchronously, on demand, on change, on blur and debounced, and gives submit and reset handlers.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```ts
import { formRootRule, hasLength, isEmail, isNotEmpty } from "@osechi/form";

const rules = {
  name: hasLength({ min: 2 }, "Name must have at least 2 letters"),
  email: isEmail("Invalid email"),
  jobs: {
    title: isNotEmpty("Enter a title"),
    [formRootRule]: (jobs: unknown[]) => (jobs.length === 0 ? "Add a job" : null),
  },
};
```

A validator returns `null` for a valid value and its error otherwise, `true` when no error is given.

`matches(regexp)` gives the same answer on every call, also for an expression with the `g` or `y` flag, and leaves its `lastIndex` as it was. The reference calls `regexp.test`, which moves `lastIndex`, so its answer for one value changes from call to call. As in the reference, `isInRange` passes `NaN`, since no comparison with it is true.

```tsx
import { createForm } from "@osechi/form";

function Profile() {
  const form = createForm({ initialValues: { name: "", email: "" }, validate: rules });
  return <input {...form.getInputProps("name")} />;
}
```

A command writes at once to the form's own state, so `getValues()`, `isTouched()`, `isDirty()` and the next command see it in the same tick. `form.values`, `form.errors` and `form.initialized` are a mirror of that state that shows it after Solid's next flush, and `getInputProps().value`, `.checked` and `.error` and the accessor `watchValue()` returns read the same mirror. `isTouched()`, `isDirty()` and `isValid()` run a tracking reader again at that flush, so `disabled={!form.isValid()}` follows the input; `getValues()` tracks nothing.

A list command moves touched state with the items, as it moves errors: after `removeListItem("items", 0)` the touched state of `items.1` is that of `items.0`. The reference leaves touched state where it was.

`getInputProps`' handler reads `currentTarget.value` only from an `input`, a `textarea` or a `select`: a custom element that fires `change` does not update the field. The reference reads the value of any target. From a native radio bound with `getInputProps(path, { type: "radio", value })` the handler stores that `value`, so a number stays a number and its radio stays checked; the reference stores the radio's string `value`, which unchecks a radio whose option is not a string.

`resetField(path)` returns a field whose initial value is an own `undefined` to `undefined`, and leaves a path the initial values do not hold as it is. The reference leaves both, since it cannot tell them apart.

As in the reference, `formRootRule` runs only inside a nested object or list of the rules record; to check the values as a whole, pass a function as `validate`. `setInitialValues` changes only the initial values and keeps the dirty state; to take the current values as the new start and clear the dirty state, call `resetDirty()`.

## Validation timing and submit

`validate()`, `validateField(path)` and `isValid(path?)` return a plain result when every rule is synchronous, and their types say so. When a rule or the validate function can return a promise, the type is the result or a promise of it, and the value is a promise once a rule returns one. `form.validating` and `isValidating(path?)` are true while a validation of the form or of that path is unsettled.

A newer validation of the same scope, the whole form or one path, supersedes an older one, and `reset` supersedes them all: the older's `AbortSignal` is aborted, its result writes no error, and it resolves with `superseded: true` beside `hasErrors: false` or `hasError: false`. The reference resolves a superseded `validate()` as valid, so its `onSubmit` could call `handleSubmit` on values a newer validation had not passed.

`validateInputOnChange` and `validateInputOnBlur` take `true` or a list of paths. A path in the list names a list item by its index (`"jobs.0.title"` is the first job only), or by `FORM_INDEX` for any index (`` `jobs.${FORM_INDEX}.title` ``); the reference matches only `FORM_INDEX`, so its list never names one item. `validateDebounce` waits that many milliseconds after the last change or blur of a path. `reset`, a direct `validateField` of the path and the disposal of the form's owner drop a pending wait; the reference's `reset` keeps it.

```tsx
<form onSubmit={form.onSubmit((values) => save(values))} onReset={form.onReset} aria-busy={form.submitting}>
```

`onSubmit(handleSubmit, handleFailure?)` validates, then calls `handleSubmit(transformedValues, event)` or `handleFailure(errors, values, event)`, with the values it validated: a field edited while asynchronous rules run is not handed over. A submit that a newer submit, `validate()` or `reset` supersedes calls neither. `form.submitting` is true until every submit in flight has settled, a promise `handleSubmit` returns included. `onSubmitPreventDefault` is `"always"` by default; with asynchronous rules the default is prevented at once in every mode, and with `"never"` or `"validation-failed"` the submit is resumed with the form's `requestSubmit(submitter)` once the rules pass, but only when the event would have submitted it: a `submit` event, or a `click` on a submit button, whose default nothing prevented before `onSubmit` ran. The submitter is the event's `submitter`, or the submit button the click came from, when it belongs to the same form, so its `formaction`, `formmethod`, `name` and `value` reach the submit, and the browser checks the form's constraints first: an empty `required` input blocks the resumed submit even after `handleSubmit` ran. If the values changed while the rules ran (compared deeply with the values it validated), nothing is resumed: `handleSubmit` still gets the validated values, and the form stays on the page until the next submit validates what it holds now. Validating again on its own would call `handleSubmit` twice for one press. The resume runs in a task of its own, after the event that started the submit has been dispatched, since a browser ignores a `requestSubmit` while it is still firing that form's `submit` event; a reset, a newer submit or the disposal of the form's owner before then drops it. The resumed `submit` event skips this form's `onSubmit` once, so the rules do not run again. The resume is scheduled after `handleSubmit` returns, so a `reset()` or `setFieldValue` that `handleSubmit` calls itself cannot drop it: the values then differ from the validated ones and nothing is resumed, or, for a form left untouched, the resume still runs. The comparison reads a `File`, `Blob`, `Map` or `Set` by its own string keys only, so a different file picked while the rules ran does not stop it. The pressed button is left out of the submit when the app has disabled it by then, and a form that was re-rendered or removed before the task runs submits nothing. A browser without `requestSubmit` gets `HTMLFormElement.submit()`, which drops the submitter and checks no constraint. A click on a `type="button"` submits nothing. A control named `submit` or `requestSubmit` does not stop it. The reference never resumes: with asynchronous rules in these modes it does not prevent the default, so the browser submits at once, before the rules settle. On a failed submit, focus moves to the first element under the event's form, in document order, whose `data-path` has an error; `focusFirstErrorOnSubmit: false` keeps focus where it is, as the reference does. A synchronous validation or `handleSubmit` that throws throws from the handler, and still ends `submitting`. The handler returns nothing, so an asynchronous validation that rejects (a `resolveValidationError` that throws on a rejected rule, say) or a promise of `handleSubmit` that rejects surfaces only as an unhandled rejection, which still ends `submitting`; catch inside `handleSubmit` or `resolveValidationError` to handle it. The reference swallows a rejected validation.

## Inputs, fields, context and actions

`getInputProps` also gives a `ref`, and `getInputNode(path)` returns the element of the form bound to that path through it, the first in document order when several are, or `null`. It finds an element only while it is in the document, and again once it is put back, so two forms with no `name` and the same path, or a path a CSS selector cannot hold, find their own. It holds each element weakly, so a form that outlives its inputs keeps none of them alive. The reference queries the document for the `data-path`. An object or list value reaches an input as a plain copy, so a `<select multiple>` bound to a list reads it without a Solid diagnostic. A `<select multiple>` writes its chosen values, as a new list, on its `change` event alone, so one choice, which a browser reports with an `input` and a `change` event, writes the value once; a direct `setValue` or `setFieldValue` still writes every new list it is given. The reference reads a select's `value`, its first chosen option, on its `onChange` alone.

`createField({ initialValue, validate })` is one field with no form. `getValue()`, `isTouched()` and `isDirty()` are exact at once and run a tracking reader again at the next flush; `field.error`, `field.isValidating` and `field.key` show the field after that flush. `isDirty()` compares the value with `initialValue` by identity. `validate()` returns a promise of the error the field shows once it settles: a newer validation or `reset()` supersedes an older one, whose signal aborts and whose result writes nothing, and its promise gives what the newest leaves. The reference writes each result as it arrives, the stale one included, resolves an asynchronous success with nothing, and gives a rejected rule's raw error when no `resolveValidationError` is set; here it gives the error's message, as `createForm` does. `reset()` does not validate, and changes `key`; `mode` changes nothing.

`createFormContext<Values>()` returns `[FormProvider, useFormContext, createForm]`: `<FormProvider form={form}>` gives its children the form, and `useFormContext()` throws `useFormContext was called outside of FormProvider context` outside one. Its provider refuses, by type, a form with asynchronous rules, so `useFormContext().validate()` is typed as a result; to provide such a form, name its rules in the third type parameter, as in `createFormContext<Values, Values, FormValidateInput<Values>>()`, and `validate()` is then typed as a result or a promise of one. By default the reference's provider takes a form with any rules and types the `validate()` a child reads as a result or a promise, so a synchronous form's child must handle a promise it never gets.

`createFormActions<Values>("login")` returns seventeen commands that each dispatch a `CustomEvent` named `osechi-form:login:<action>` on `window`; every mounted `createForm({ name: "login" })` runs it. A form adds its listeners in an effect, so never on the server, and removes them with its owner; a form with no `name` listens for nothing, where the reference listens for the name `undefined`. Call the commands in the browser, as from an event handler. A `name` with anything but letters, digits and dashes throws, in `createForm` and in `createFormActions`.

## The rules this package follows

It is a logic library: one kebab-case module per public function, named for it, a barrel in file order, no state at module level, no `instanceof`, no browser global outside an effect's apply or a function typed `BrowserCallback`, and no runtime dependency but its peers `solid-js` and `@solidjs/web`. Errors are caught in three places only: where a rule runs, so a rule that throws or rejects gives its error, where that error's message is read, so an error whose message or tag throws when read gives `"Unknown error"`, and in `isJSONString`.

## Exports

`src/index.ts` exports `createForm`, `createField`, `createFormContext`, `createFormActions`, every validator, `schemaResolver`, the constants and the types. Each one's doc comment says what it does.
