# Form

`@osechi/form` holds the values, errors and state of a form or of one field and gives each input its props. The section shows one topic at a time, picked in `Form topic`, and the same examples are the stories under `Form` in Storybook.

## Sub-features

- `form-create`: a submit held back by its errors, a submit that goes through, and a reset, after which a submit is held back again.
- `form-field`: one field with no form, checked on change, on blur and through a server, and a checkbox.
- `form-values`: `setValues`, `setFieldValue`, `setInitialValues`, `initialize`, `reset`, `transformValues`, `onValuesChange`, `watch`, `watchValue` and `cascadeUpdates`.
- `form-errors`: `initialErrors`, `setErrors`, `setFieldError` with markup, `clearFieldError`, `clearErrors`, and `setValues` on one of two refused fields.
- `form-validation`: rules, `formRootRule`, a rule that reads another field, one function, `validateInputOnChange`, `validateInputOnBlur` on a text input, a group of checkboxes and a `PinInput`, `FORM_INDEX`, `clearInputErrorOnChange`, `isValid`, an asynchronous rule with `validateDebounce`, and focus on the first invalid field.
- `form-schema`: `schemaResolver` over a Standard Schema that answers at once and one that answers later.
- `form-validators`: each ready-made validator, and one with no message.
- `form-nested`: an object and a list, with each list command, and a `formRootRule` that each command runs.
- `form-status`: touched, dirty, submitting and `touchTrigger`.
- `form-input-props`: a text input, radios, a control of the app's own, `enhanceGetInputProps` and `initialize`.
- `form-get-field`: `getField` given to a component that also takes a `createField`, `when`, `emailRegexp`, and `focusInput` on a text input and on a group with a disabled first radio.
- `form-custom-input`: `createFormField` in an input of the app's own, whose half-typed text a reset and a write of the form drop.
- `form-modes`: `controlled` and `uncontrolled`, which behave alike since `mode` changes nothing, and a conditional field.
- `form-context`: `createFormContext`.
- `form-actions`: `createFormActions`.
- `form-recipes`: values from a request, a draft kept in local storage, and rows reordered with buttons.
- `form-all-inputs`: `TextInput`, `Input`, `InputBase` and the browser's select, multiple select, textarea, checkbox and radio.

## How to get to it (user POV)

- Open the playground root page `/`, scroll to the `Form` section below `TextInput`, and pick a topic in `Form topic`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

Each drive isolates the section with `focusOn`, picks its topic, and captions the state before and after.

- **createForm.** `apps/playground/tests/form.e2e.ts` drives "a form holds an empty submit back, sends a filled one and starts over".
- **createField.** `apps/playground/tests/form.e2e.ts` drives "a field checks itself while the user types, on leaving it and through a server".
- **Values.** `apps/playground/tests/form.e2e.ts` drives "commands write, reset and load the values, and watchers follow them".
- **Errors.** `apps/playground/tests/form.e2e.ts` drives "errors start, change and clear from outside the validation".
- **Validation.** `apps/playground/tests/form.e2e.ts` drives "validation runs on submit, on change, on leaving a field and through a server".
- **Schema validation.** `apps/playground/tests/form.e2e.ts` drives "a schema checks a form at once and through a promise".
- **Validators.** `apps/playground/tests/form.e2e.ts` drives "every ready-made validator refuses a bad value and passes a good one".
- **Nested fields.** `apps/playground/tests/form.e2e.ts` drives "nested objects and lists keep each value and error on its own row, and a list has a rule of its own".
- **Status.** `apps/playground/tests/form.e2e.ts` drives "a form knows what was touched, changed and is being sent".
- **getInputProps.** `apps/playground/tests/form.e2e.ts` drives "input props drive a text input, radios and a control of the app's own".
- **getField.** `apps/playground/tests/form.e2e.ts` drives "a part of the page takes one field of the form, and buttons move the focus to an input".
- **createFormField.** `apps/playground/tests/form.e2e.ts` drives "an input of the app's own drops its half-typed text when the form is reset or written".
- **Controlled and uncontrolled.** `apps/playground/tests/form.e2e.ts` drives "both modes show, read and write a value and keep a conditional field".
- **createFormContext.** `apps/playground/tests/form.e2e.ts` drives "a component deep in the tree uses the form of its provider".
- **createFormActions.** `apps/playground/tests/form.e2e.ts` drives "buttons outside a named form change it".
- **Recipes.** `apps/playground/tests/form.e2e.ts` drives "a form loads its values, keeps a draft over a reload and reorders its rows".
- **All inputs.** `apps/playground/tests/form.e2e.ts` drives "the inputs the library has and the browser's own write the form and reset with it".

## Gotchas

- The server renders only the first topic, `createForm`. The others render in the browser when they are picked, so this drive does not hydrate them.
- `verify-form` holds the contract of each function for generated histories. This drive proves that a user can reach each one.
