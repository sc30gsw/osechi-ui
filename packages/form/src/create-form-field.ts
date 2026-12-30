import { type Accessor, createEffect, createMemo, onCleanup, untrack } from "solid-js";
import { type FormField, formFieldOf, isSameField } from "#/src/internal-form-field.ts";
import { type CreateFormFieldOptions, type CreateFormFieldReturn } from "#/src/types.ts";

/**
 * Tells an input of your own which field of a form it is bound to. Give it a function that returns
 * the `onChange` the input was given: `getInputProps` of `createForm`, `getField` and `createField`
 * mark theirs.
 *
 * `onExternalWrite` runs right after the form writes the field with `setFieldValue`, `setValues`,
 * `initialize`, `reset`, `resetField` or a list command, also when the value stays the same, and
 * when the input is bound to another field. It does not run for what the input reports itself. Use
 * it to drop what the form does not know, such as half-typed text. Do not call `onChange` in it.
 *
 * ```tsx
 * function AmountInput(props: { value?: number; onChange?: (value: number | undefined) => void }) {
 *   const [typed, setTyped] = createSignal<string>();
 *   createFormField(() => props.onChange, { onExternalWrite: () => setTyped(undefined) });
 *   const type = (text: string) => {
 *     setTyped(text);
 *     props.onChange?.(text === "" || Number.isNaN(Number(text)) ? undefined : Number(text));
 *   };
 *   const shown = () => typed() ?? props.value?.toString() ?? "";
 *   return <input value={shown()} onInput={(event) => type(event.currentTarget.value)} />;
 * }
 * ```
 */
export function createFormField<Value = unknown>(
  onChange: Accessor<unknown>,
  options: CreateFormFieldOptions<Value> = {},
): CreateFormFieldReturn<Value> {
  const field = createMemo(() => formFieldOf(onChange()), { equals: isSameField });
  const tell = (value: unknown) => {
    untrack(() => options.onExternalWrite?.(value as Value));
  };
  const follow = (next: FormField | undefined) => ({ field: next, stop: next?.onWrite(tell) });
  let bound = follow(untrack(field));
  createEffect(field, (next) => {
    if (isSameField(bound.field, next)) return;
    bound.stop?.();
    bound = follow(next);
    if (next !== undefined) tell(next.newest());
  });
  onCleanup(() => {
    bound.stop?.();
  });
  return {
    bound: () => {
      const now = field();
      return now !== undefined;
    },
    path: () => field()?.path ?? null,
    value: () => field()?.value() as Value | undefined,
  };
}
