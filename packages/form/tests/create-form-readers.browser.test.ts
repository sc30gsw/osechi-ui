import { createEffect, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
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

test("key gives a path another key at the first initialize and at each reset, and never one it had", () => {
  const form = mountForm<Values>({ initialValues: { a: "" } });
  const keyNow = () => {
    flush();
    return form.key("a");
  };

  const keys = [keyNow()];
  form.initialize({ a: "b" });
  keys.push(keyNow());
  form.reset();
  keys.push(keyNow());
  form.reset();
  keys.push(keyNow());

  expect(new Set(keys).size).toBe(4);
});

test("resetField leaves no dirty flag of its field, whether or not the initial values hold it", () => {
  const form = mountForm<Record<string, string>>({ initialValues: { a: "" } });

  form.setValues({ a: "b", added: "c" });
  expect(form.getDirty()).toStrictEqual({ a: true, added: true });
  form.resetField("a");
  form.resetField("added");

  expect(form.getDirty()).toStrictEqual({});
});

test("reset calls onValuesChange with the initial values and the values before it", () => {
  const onValuesChange = vi.fn();
  const form = mountForm<Values>({ initialValues: { a: "" }, onValuesChange });
  form.setFieldValue("a", "b");
  onValuesChange.mockClear();

  form.reset();

  expect(onValuesChange.mock.calls).toStrictEqual([[{ a: "" }, { a: "b" }]]);
});

test("a form named by the empty string is a form with no name", () => {
  const form = mountForm<Values>({ name: "", initialValues: { a: "" } });

  expect(form.getInputProps("a")["data-path"]).toBe("a");
});

test("onSubmit and onReset run with no event", () => {
  const form = mountForm<Values>({
    initialValues: { a: "" },
    validate: { a: () => "wrong" },
    onSubmitPreventDefault: "validation-failed",
  });
  const [handleSubmit, handleFailure] = [vi.fn(), vi.fn()];
  form.setFieldValue("a", "b");

  form.onSubmit(handleSubmit, handleFailure)();
  form.onReset();

  expect(handleSubmit).not.toHaveBeenCalled();
  expect(handleFailure).toHaveBeenCalledExactlyOnceWith({ a: "wrong" }, { a: "b" }, undefined);
  expect(form.getValues()).toStrictEqual({ a: "" });
});

test.each([
  ["null", null],
  ["an object with only a preventDefault", { preventDefault: () => undefined }],
  ["an object with only an eventPhase", { eventPhase: 1 }],
] as const)("onChange stores %s as the value, as it is no event", (_name, value) => {
  const form = mountForm<{ a: unknown }>({ initialValues: { a: "" } });

  form.getInputProps("a").onChange(value);

  expect(form.getValues()).toStrictEqual({ a: value });
});

test("a file in a list gets no key of the form's own", () => {
  const file = new File(["a"], "a.txt");
  const form = mountForm<{ files: File[] }>({ initialValues: { files: [] } });

  form.insertListItem("files", file);
  flush();

  expect(form.values.files[0]).toBe(file);
  expect(Object.getOwnPropertySymbols(file)).toStrictEqual([]);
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

test("a write to the empty object the app gave as an initial value does not show in the form", () => {
  const initialValues: { meta: Record<string, string> } = { meta: {} };
  const form = mountForm({ initialValues });

  initialValues.meta.a = "written outside";

  expect(form.values).toStrictEqual({ meta: {} });
});
