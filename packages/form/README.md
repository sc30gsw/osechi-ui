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

A command writes at once to the form's own state, so `getValues()` and the next command see it in the same tick. `form.values`, `form.errors` and what `getInputProps` gives are stores that show the new state after Solid's next flush.

## The rules this package follows

It is a logic library: one kebab-case module per public function, named for it, a barrel in file order, no state at module level, no `instanceof`, no browser global, and no runtime dependency but its peers `solid-js` and `@solidjs/web`. Errors are caught in two places only: where a rule runs, so a rule that throws or rejects gives its error, and in `isJSONString`.

## Exports

`src/index.ts` exports `createForm`, every validator, `schemaResolver`, the constants and the types. Each one's doc comment says what it does.
