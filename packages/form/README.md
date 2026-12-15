# @osechi/form

Form state and validation for Solid 2.0: `createForm`, the validators, `schemaResolver`, `formRootRule` and `FORM_INDEX`. `createForm` validates synchronously; async validation and submit come later.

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

## The rules this package follows

It is a logic library: one kebab-case module per public function, named for it, a barrel in file order, no state at module level, no `instanceof`, no browser global, and no runtime dependency but its peers `solid-js` and `@solidjs/web`. Errors are caught in two places only: where a rule runs, so a rule that throws or rejects gives its error, and in `isJSONString`.

## Exports

`src/index.ts` exports `createForm`, every validator, `schemaResolver`, the constants and the types. Each one's doc comment says what it does.
