import { expectTypeOf, test } from "vite-plus/test";
import {
  type CreateFormInput,
  type CreateFormReturn,
  type FormArrayElement,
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
