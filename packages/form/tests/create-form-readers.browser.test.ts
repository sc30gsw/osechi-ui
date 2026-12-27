import { createEffect, flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";
import { type CreateFormReturn } from "#/src/index.ts";
import { mount, mountForm } from "#/tests/support/harness.ts";

type Values = { a: string };
type Form = CreateFormReturn<Values>;

function readings<Value>(read: () => Value): Value[] {
  return mount(() => {
    const seen: Value[] = [];
    createEffect(
      () => {
        const value = read();
        seen.push(value);
        return value;
      },
      () => undefined,
    );
    return seen;
  });
}

describe("a reader of the form", () => {
  test.each([
    ["isTouched", (form: Form) => form.isTouched("a")],
    ["isDirty", (form: Form) => form.isDirty("a")],
    ["isValidating", (form: Form) => form.isValidating("a")],
  ] as const)("%s alone reruns its reader after the next flush", (_name, read) => {
    const form = mountForm<Values>({
      initialValues: { a: "" },
      validateInputOnChange: true,
      validate: { a: (async () => null) as never },
    });
    const seen = readings(() => read(form));

    form.setFieldValue("a", "b");
    flush();

    expect(seen.at(0)).toBe(false);
    expect(seen.at(-1)).toBe(true);
  });

  test.each([
    ["the error a field has", (form: Form) => form.setFieldError("a", "wrong")],
    ["no error to a field that has none", (form: Form) => form.setFieldError("b", null)],
    ["the errors it was given back", (form: Form) => form.setErrors((errors) => errors)],
    ["the value a field has", (form: Form) => form.setFieldValue("a", "")],
    ["focus to a touched field", (form: Form) => form.getInputProps("a").onFocus?.()],
  ] as const)("does not rerun when a command gives %s", (_name, command) => {
    const form = mountForm<Values>({
      initialValues: { a: "" },
      initialErrors: { a: "wrong" },
      initialTouched: { a: true },
      clearInputErrorOnChange: false,
    });
    form.setFieldValue("a", "");
    flush();
    const seen = readings(() => form.isDirty());

    command(form);
    flush();

    expect(seen).toStrictEqual([false]);
  });
});

test("a validation that answers at once reruns no reader while another field still validates", () => {
  const form = mountForm<Record<string, string>>({
    initialValues: { a: "", b: "" },
    validate: { a: (() => new Promise(() => undefined)) as never, b: () => null },
  });
  void form.validateField("a");
  flush();
  const seen = readings(() => form.isValidating("a"));

  void form.validateField("b");
  flush();

  expect(seen).toStrictEqual([true]);
});

test("a write to one field of a class instance reruns no reader of another", () => {
  class Item {
    name = "a";
    size = 1;
  }
  const form = mountForm({ initialValues: { item: new Item() } });
  const seen = readings(() => form.values.item.name);

  form.setFieldValue("item.size", 2);
  flush();

  expect(seen).toStrictEqual(["a"]);
});
