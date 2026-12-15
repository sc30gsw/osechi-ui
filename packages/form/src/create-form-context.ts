import { createContext, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createForm } from "#/src/create-form.ts";
import {
  type CreateContextForm,
  type CreateFormReturn,
  type FormMembers,
  type FormProviderProps,
  type FormValidateInput,
  type SyncFormRulesRecord,
} from "#/src/types.ts";

/**
 * A context for one shape of form values: `[FormProvider, useFormContext, createForm]`.
 * `FormProvider` takes a `form` and its `children`; `useFormContext()` returns the form of the
 * nearest provider and throws `useFormContext was called outside of FormProvider context`
 * outside one; the third member is `createForm` typed for these values.
 *
 * ```tsx
 * const [FormProvider, useFormContext, createUserForm] = createFormContext<{ name: string }>();
 * <FormProvider form={createUserForm({ initialValues: { name: "" } })}>...</FormProvider>;
 * ```
 */
export function createFormContext<
  Values extends object,
  TransformedValues = Values,
  Rules extends FormValidateInput<Values> = SyncFormRulesRecord<Values>,
>(): [
  (props: FormProviderProps<FormMembers<Values, TransformedValues, boolean>>) => JSX.Element,
  () => CreateFormReturn<Values, TransformedValues, Rules>,
  CreateContextForm<Values, TransformedValues>,
] {
  const FormContext = createContext<FormMembers<Values, TransformedValues, boolean> | null>(null);
  const FormProvider = (
    props: FormProviderProps<FormMembers<Values, TransformedValues, boolean>>,
  ) =>
    FormContext({
      value: props.form,
      get children() {
        return props.children;
      },
    });
  const useFormContext = () => {
    const form = useContext(FormContext);
    if (form === null) throw new Error("useFormContext was called outside of FormProvider context");
    return form as CreateFormReturn<Values, TransformedValues, Rules>;
  };
  return [FormProvider, useFormContext, createForm as CreateContextForm<Values, TransformedValues>];
}
