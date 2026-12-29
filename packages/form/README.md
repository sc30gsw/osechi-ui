# @osechi/form

Form state and validation for Solid 2.0. `src/index.ts` exports every function, validator, constant and type, and each one's doc comment, in `src/<file>.ts` and in your editor, says what it does. This page covers what the doc comments leave out.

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

`matches(regexp)` gives the same answer on every call, also for an expression with the `g` or `y` flag, and leaves its `lastIndex` as it was.

```tsx
import { createForm } from "@osechi/form";

function Profile() {
  const form = createForm({ initialValues: { name: "", email: "" }, validate: rules });
  return <input {...form.getInputProps("name")} />;
}
```

`isTouched()`, `isDirty()` and `isValid()` run a tracking reader again at Solid's next flush, so `disabled={!form.isValid()}` follows the input; `getValues()` tracks nothing.

A list command moves touched state with the items, as it moves errors: after `removeListItem("items", 0)` the touched state of `items.1` is that of `items.0`.

A list command also moves a validation in flight with its rows, so each error lands on the row it judged. A replaced row is a new row: the errors, the touched state and the validation of the one before go, as those of a removed row do. A validation in flight of the list itself, or of an object that holds it, is dropped. One that waits still runs, on the values it then finds; the reference drops it. `validate()` and `handleFailure` get the errors at the paths they were judged at, and `form.errors` holds them at the new paths. The reference drops a validation in flight of a row that moved, and the errors of a `validate()` in flight across a list command.

`validate()` in flight across a list command still lands what it judged, the error of the list itself included.

`validateField` and `isValid` of an object or a list run its `formRootRule` alone, or else only the rules inside it. A `formRootRule` runs whatever its value is, also when that is `undefined`.

A list command clears the error of the list itself unless `clearInputErrorOnChange` is `false`. When the list has a rule of its own, a function or a `formRootRule`, and `validateInputOnChange` is `true` or names the list, the command runs that rule instead.

`getInputProps`' handler reads `currentTarget.value` only from an `input`, a `textarea` or a `select`: a custom element that fires `change` does not update the field. From a native radio bound with `getInputProps(path, { type: "radio", value })` the handler stores that `value`, so a number stays a number and its radio stays checked; the reference stores the radio's string `value`, which unchecks a radio whose option is not a string.

`resetField(path)` returns a field whose initial value is an own `undefined` to `undefined`, and leaves the value of a path the initial values do not hold as it is. The reference leaves both, since it cannot tell them apart.

`isDirty(path)` answers with the dirty flag of exactly that path, so after `setDirty({ "address.city": true })` both `isDirty()` and `isDirty("address.city")` are `true`, while `isDirty("address")` compares the values. A write sets the flag of its path. `setInitialValues` and the first `initialize` compare the values with the new initial ones and set each flag again. A flag you set through `setDirty` or `initialDirty` stays until that path, or one above or under it, is written.

`isDirty` compares two instances of one class by what their `valueOf` returns, or, without one, their `toString`, as the reference does. So an edited `URL` or `Temporal` value makes the form dirty, and a date object set back to the same moment does not, whatever its public fields cache. A change to a public property that neither method tells is not dirty: give the class a `valueOf` that covers it, or call `setDirty`. An instance whose class has neither method is compared by its own properties. A `valueOf` or `toString` that throws, as one that reads a `#private` field does on a copy, or that returns an object is passed over, where the reference throws.

`isDirty` also compares what a value without readable properties holds. Two `Map`s or `Set`s are equal when they hold the same entries, in any order, also when what they hold points back to them. The fields a subclass of `Map` or `Set` adds are not compared. A `FileList` is compared file by file. A value whose contents cannot be read at once, as a `File`, a `Blob`, an `ArrayBuffer` or an instance with no property of its own and no `valueOf` or `toString`, is equal to itself alone, so writing a second one with the same contents makes the form dirty. The reference takes any two `Map`s, `Set`s, `ArrayBuffer`s or such instances as equal, so a changed one leaves its form clean.

`TransformedValues<typeof form>` is the type of what `handleSubmit` gets, for a submit function written apart from the form.

With a function as `validate`, let `createForm` infer its types. An explicit type argument, as in `createForm<Values>({ validate: (values) => ... })`, stops TypeScript from inferring what the function returns, so `validate()`, `validateField()` and `isValid()` are typed as a result or a promise. Type `initialValues` instead, or name the result too: `createForm<Values, Values, FormErrors>(...)`.

To check the values as a whole, pass a function as `validate`. `setInitialValues` changes only the initial values, and the dirty state follows; to take the current values as the new start and clear the dirty state, call `resetDirty()`.

## Validation timing and submit

`form.validating` and `isValidating(path?)` are true while a validation of the form or of that path is unsettled.

A superseded validation's `AbortSignal` is aborted, and it writes nothing. An older `validate()` resolves with the newest validation's result as soon as there is one, so `if (!(await form.validate()).hasErrors)` never passes on values the newest validation refused. A validation that throws at once gives no result, so the older ones wait for their own rules, also when a later validation settles first; each then resolves with that later result, or with its own when there is none. So does a `validate()` from before a `reset()`, with the result of the newest validation since the reset. An older `validateField()` resolves with `superseded: true` beside `hasError: false`.

`validateInputOnChange` and `validateInputOnBlur` take `true` or a list of paths. A path in the list names a list item by its index (`"jobs.0.title"` is the first job only), or by `FORM_INDEX` for any index; the reference matches only `FORM_INDEX`, so its list never names one item. `validateDebounce` waits that many milliseconds after the last change or blur of a path. The error of the path goes when the wait starts, and `isValidating` answers `true` for it until the result is in. `reset`, a direct `validateField` of the path and the disposal of the form's owner drop a pending wait; the reference keeps it through a direct `validateField`.

Give `getInputProps` to the root of a group of inputs, such as `Checkbox.Group` or `PinInput`, and the field hears the focus of each input inside: the first focus touches it, and `validateInputOnBlur` validates it each time an input loses the focus, also to the next one of the group. An `onBlur` of your own on the root does not turn this off; `withFocus: false` does.

```tsx
<form onSubmit={form.onSubmit((values) => save(values))} onReset={form.onReset} aria-busy={form.submitting}>
```

`onSubmit(handleSubmit, handleFailure?)` calls `handleSubmit(transformedValues, event)` or `handleFailure(errors, values, event)`: a field edited while asynchronous rules run is not handed over. When your code calls `validate()` while they run, the submit waits for that newer validation and hands over the values it judged; when that `validate()` throws at once, the submit goes on with its own result. A `reset()` or a newer submit drops the submit, which then calls neither handler; a newer submit whose validation throws at once leaves it as it was. `form.submitting` is true until every submit in flight has settled, a promise `handleSubmit` returns included, or until `reset()`, which drops them. A submit resumes only from a `submit` event, or a `click` on a submit button, whose default nothing prevented before `onSubmit` ran, and with the event's `submitter`, or the submit button the click came from, only when it belongs to the same form. The browser checks the form's constraints first, so an empty `required` input blocks the resumed submit even after `handleSubmit` ran. If the values changed while the rules ran (compared deeply with the values it validated), nothing is resumed: `handleSubmit` still gets the validated values, and the form stays on the page until the next submit validates what it holds now. Validating again on its own would call `handleSubmit` twice for one press. The resume waits for the end of the dispatch because a browser ignores a `requestSubmit` while it is still firing that form's `submit` event. It is scheduled after `handleSubmit` returns, so a `reset()` or `setFieldValue` that `handleSubmit` calls itself cannot drop it: the values then differ from the validated ones and nothing is resumed, or, for a form left untouched, the resume still runs. A different file picked while the rules ran stops it too. The pressed button is left out of the submit when the app has disabled it by then, and a form that was re-rendered or removed before the task runs submits nothing. `HTMLFormElement.submit()`, in a browser without `requestSubmit`, drops the submitter and checks no constraint. A click on a `type="button"` submits nothing. A control named `submit` or `requestSubmit` does not stop it. The reference never resumes: with asynchronous rules in these modes it does not prevent the default, so the browser submits at once, before the rules settle. The first element with an error is found in document order; `focusFirstErrorOnSubmit: false` keeps focus where it is, as the reference does. A synchronous validation or `handleSubmit` that throws throws from the handler, and still ends `submitting`. The handler returns nothing, so an asynchronous validation that rejects (a `resolveValidationError` that throws on a rejected rule, say) or a promise of `handleSubmit` that rejects surfaces only as an unhandled rejection, which still ends `submitting`; catch inside `handleSubmit` or `resolveValidationError` to handle it. A validation that rejects after its submit was decided or dropped surfaces nothing. The reference swallows a rejected validation.

## Inputs, fields, context and actions

`getInputProps` also gives a `ref`, and `getInputNode(path)` returns the element of the form bound to that path through it, the first in document order when several are, or `null`. It finds an element only while it is in the document, and again once it is put back, so two forms with no `name` and the same path, or a path a CSS selector cannot hold, find their own. It holds each element weakly, so a form that outlives its inputs keeps none of them alive. The reference queries the document for the `data-path`. A value that is a class instance with no property of its own, such as one that holds all its state in `#private` fields, is served as it is by `form.values`, `watchValue`, `getInputProps` and `createField`. The form marks such an instance raw for every Solid store of the page, so do not share it with a store of your own that should track it. A write at a path into it, as `setFieldValue("price.cents", 5)`, is not supported: set the instance as a whole. An instance with public and `#private` fields is served as a copy, as any other object, and its methods then throw on a private field: give its class to `markRaw` from `solid-js`, once, and the form serves each instance as it is and writes nothing at a path into it, so set it as a whole. The reference serves the instance itself until the first write, and a copy with no private fields from then on.

`getField(path)` gives a field of the form with the members of `createField`, so one component takes either:

```tsx
function MailInput(props: { field: CreateFieldReturn<string> }) {
  return <TextInput label="Mail" {...props.field.getInputProps()} />;
}

<MailInput field={form.getField("contact.mail")} />;
```

`createFormField(() => props.onChange, { onExternalWrite })` is for an input of your own that holds something the form does not know, such as the half-typed text of a number. A half-typed text and an empty field both reach the form as no value, so the value alone cannot tell the input to drop its text. `onExternalWrite` runs with the value of the field each time the form writes it, also when the value stays the same, and when the input is bound to another field, as in a list whose rows move. It does not run for what the input reports itself, nor for `setFieldValue(path, value, { forceUpdate: false })`. The accessors `bound`, `path` and `value` tell which field the input is bound to and what the form shows. The reference has a `subscribe` option, which renders the component again at each write. Here reading `value()` subscribes, so there is none. The `onChange` of a radio of `createField` is bound too, which the reference's is not. For a radio, `value()` and `onExternalWrite` give the value of the field, not whether that radio is chosen. An `onChange` that you or `enhanceGetInputProps` wrap in another function is not bound.

`FormPath<Values, string>` is the type of the paths that hold a string, for a component that takes the form and a path. A field of a form resolves `validate()` with `null` when a newer validation, a reset or the removal of its row supersedes it, where a field of `createField` resolves with the newest error.

`focusInput(path, options)` focuses the element `getInputNode(path)` finds. When that element cannot take the focus, as the root of a `Radio.Group`, it focuses the first `input`, `textarea`, `select`, `button`, editable element or element with a `tabindex` other than `-1` inside that can. One of those marked with `data-form-focus` comes before all others. For a native radio that is disabled, it focuses the next one of its group that can take the focus. A custom element with none of these inside is asked to take the focus itself, which a shadow root with `delegatesFocus` does. Nothing in a hidden or inert part gets the focus.

An object or list value reaches an input as a plain copy, so a `<select multiple>` bound to a list reads it without a Solid diagnostic. A `<select multiple>` writes its chosen values, as a new list, on its `change` event alone, so one choice, which a browser reports with an `input` and a `change` event, writes the value once; a direct `setValue` or `setFieldValue` still writes every new list it is given. The reference reads a select's `value`, its first chosen option, on its `onChange` alone.

`createField`'s `reset()` does not validate. A new value supersedes a validation in flight, whose result is then dropped. The reference resolves an asynchronous success with nothing, and gives a rejected rule's raw error when no `resolveValidationError` is set; here it gives the error's message, as `createForm` does.

To provide a form with asynchronous rules through `createFormContext`, name its rules in the third type parameter, as in `createFormContext<Values, Values, FormValidateInput<Values>>()`. By default the reference's provider takes a form with any rules and types the `validate()` a child reads as a result or a promise, so a synchronous form's child must handle a promise it never gets.

A form adds the listeners for `createFormActions` in an effect, so never on the server, and removes them with its owner; a form with no `name` listens for nothing, where the reference listens for the name `undefined`. `createFormActions` throws on a `name` that is empty or holds anything but letters, digits and dashes. `createForm` throws on that same `name` except the empty one: `createForm({ name: "" })` does not throw and listens for nothing, as a form with no `name`.
