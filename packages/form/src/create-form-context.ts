import { createContext, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createForm } from "#/src/create-form.ts";
import {
  type CreateContextForm,
  type FormMembers,
  type FormProviderProps,
  type FormValidateInput,
  type HasAsyncRules,
  type SyncFormRulesRecord,
} from "#/src/types.ts";

type ContextForm<Values, TransformedValues, Rules> = FormMembers<
  Values,
  TransformedValues,
  HasAsyncRules<Rules>
>;

/**
 * A context for one shape of form values: `[FormProvider, useFormContext, createForm]`.
 * `FormProvider` takes a `form` and its `children`; `useFormContext()` returns the form of the
 * nearest provider and throws `useFormContext was called outside of FormProvider context`
 * outside one; the third member is `createForm` typed for these values. The provider takes a form
 * with asynchronous rules only when `Rules` allows them, as `FormValidateInput<Values>` does, so the
 * `validate()` a child reads is typed the way it runs.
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
  (props: FormProviderProps<ContextForm<Values, TransformedValues, Rules>>) => JSX.Element,
  () => ContextForm<Values, TransformedValues, Rules>,
  CreateContextForm<Values, TransformedValues>,
] {
  const FormContext = createContext<ContextForm<Values, TransformedValues, Rules> | null>(null);
  const FormProvider = (props: FormProviderProps<ContextForm<Values, TransformedValues, Rules>>) =>
    FormContext({
      value: props.form,
      get children() {
        return props.children;
      },
    });
  const useFormContext = () => {
    const form = useContext(FormContext);
    if (form === null) throw new Error("useFormContext was called outside of FormProvider context");
    return form;
  };
  return [FormProvider, useFormContext, createForm as CreateContextForm<Values, TransformedValues>];
}
