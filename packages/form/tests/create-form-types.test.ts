import { expectTypeOf, test } from "vite-plus/test";
import {
  type CreateFormInput,
  type CreateFormReturn,
  type FormArrayElement,
  type FormErrors,
  type FormValidationResult,
  type InputProps,
  type TransformedValues,
  createForm,
  isNotEmpty,
} from "#/src/index.ts";

type Values = { a: string };

test("transformValues is optional exactly when the transformed values are the values", () => {
  expectTypeOf<{ initialValues: Values }>().toExtend<CreateFormInput<Values>>();
  expectTypeOf<{ initialValues: Values }>().toExtend<CreateFormInput<Values, Values>>();
  expectTypeOf<{ initialValues: Values }>().not.toExtend<CreateFormInput<Values, number>>();
  expectTypeOf<{
    initialValues: Values;
    transformValues: (values: Values) => number;
  }>().toExtend<CreateFormInput<Values, number>>();
});

test("createForm infers the transformed values from transformValues, else gives the values", () => {
  const transformed = () => createForm({ initialValues: { a: "" }, transformValues: () => 1 });
  const plain = () => createForm({ initialValues: { a: "" } });
  const validated = () =>
    createForm({ initialValues: { a: "" }, validate: { a: isNotEmpty("Required") } });

  expectTypeOf<
    ReturnType<ReturnType<typeof transformed>["getTransformedValues"]>
  >().toEqualTypeOf<number>();
  expectTypeOf<
    ReturnType<ReturnType<typeof plain>["getTransformedValues"]>
  >().toEqualTypeOf<Values>();
  expectTypeOf<
    ReturnType<ReturnType<typeof validated>["getTransformedValues"]>
  >().toEqualTypeOf<Values>();
  expectTypeOf<ReturnType<typeof plain>>().toExtend<CreateFormReturn<Values>>();
});

test("createForm refuses transformed values with no transformValues", () => {
  type Options = NonNullable<Parameters<typeof createForm<Values, number>>[0]>;

  expectTypeOf<{ initialValues: Values }>().not.toExtend<Options>();
  expectTypeOf<{ initialValues: Values; transformValues: () => number }>().toExtend<Options>();
});

test("TransformedValues gives the type of what handleSubmit gets", () => {
  const transformed = () => createForm({ initialValues: { a: "" }, transformValues: () => 1 });
  const plain = () => createForm({ initialValues: { a: "" } });

  expectTypeOf<TransformedValues<ReturnType<typeof transformed>>>().toEqualTypeOf<number>();
  expectTypeOf<TransformedValues<ReturnType<typeof plain>>>().toEqualTypeOf<Values>();
});

test("insertListItem and replaceListItem take the item type of the list a path names", () => {
  type Lists = {
    users: { name: string; age: number }[];
    groups: { members: { id: number }[] }[];
    tags: string[];
  };
  type Form = CreateFormReturn<Lists>;

  expectTypeOf<FormArrayElement<Lists, "users">>().toEqualTypeOf<{ name: string; age: number }>();
  expectTypeOf<FormArrayElement<Lists, "groups.0.members">>().toEqualTypeOf<{ id: number }>();
  expectTypeOf<FormArrayElement<Lists, "tags">>().toEqualTypeOf<string>();
  expectTypeOf<Form["insertListItem"]>().toBeCallableWith("users", { name: "a", age: 1 }, 0);
  expectTypeOf<Form["insertListItem"]>().toBeCallableWith("groups.0.members", { id: 1 });
  expectTypeOf<Form["replaceListItem"]>().toBeCallableWith("tags", 0, "a");
});

test("createForm types the values a validate function gets, and what validate() returns", () => {
  const sync = () =>
    createForm({
      initialValues: { a: "", n: 1 },
      validate: (values) => {
        expectTypeOf(values).toEqualTypeOf<{ a: string; n: number }>();
        return { a: values.a === "" ? "Required" : null };
      },
    });
  const later = () =>
    createForm({
      initialValues: { a: "" },
      transformValues: (values) => values.a.length,
      validate: async (values) => ({ a: values.a === "" ? "Required" : null }),
    });

  expectTypeOf<
    ReturnType<ReturnType<typeof sync>["validate"]>
  >().toEqualTypeOf<FormValidationResult>();
  expectTypeOf<ReturnType<ReturnType<typeof later>["validate"]>>().toEqualTypeOf<
    FormValidationResult | Promise<FormValidationResult>
  >();
  expectTypeOf<
    ReturnType<ReturnType<typeof later>["getTransformedValues"]>
  >().toEqualTypeOf<number>();
});

test("explicit type arguments make validate() a result or a promise unless they name the result", () => {
  const named = () => createForm<Values>({ initialValues: { a: "" }, validate: () => ({}) });
  const full = () =>
    createForm<Values, Values, FormErrors>({ initialValues: { a: "" }, validate: () => ({}) });

  expectTypeOf<ReturnType<ReturnType<typeof named>["isValid"]>>().toEqualTypeOf<
    boolean | Promise<boolean>
  >();
  expectTypeOf<ReturnType<ReturnType<typeof full>["isValid"]>>().toEqualTypeOf<boolean>();
});

test("the props of a checkbox carry checked and no value, and those of other inputs a value", () => {
  type Form = CreateFormReturn<{ on: boolean; name: string }>;
  const checkbox = (form: Form) => form.getInputProps("on", { type: "checkbox" });
  const radio = (form: Form) => form.getInputProps("name", { type: "radio", value: "a" });
  const text = (form: Form) => form.getInputProps("name");

  expectTypeOf<ReturnType<typeof checkbox>["value"]>().toEqualTypeOf<undefined>();
  expectTypeOf<ReturnType<typeof radio>["value"]>().toEqualTypeOf<string | undefined>();
  expectTypeOf<ReturnType<typeof text>["value"]>().toEqualTypeOf<string | undefined>();
  expectTypeOf<ReturnType<typeof checkbox>>().toExtend<InputProps<boolean>>();
});
