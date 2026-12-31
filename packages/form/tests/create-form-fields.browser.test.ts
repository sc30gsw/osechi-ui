import { createEffect, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
import { type InputProps } from "#/src/index.ts";
import { disposeOnUnmount, mount, mountForm } from "#/tests/support/harness.ts";

function inputProps(fields: Record<string, unknown>): Record<string, unknown> {
  return {
    error: undefined,
    ...fields,
    onChange: expect.any(Function),
    onInput: expect.any(Function),
    onFocus: expect.any(Function),
    onBlur: expect.any(Function),
    onFocusIn: expect.any(Function),
    onFocusOut: expect.any(Function),
    "data-path": expect.any(String),
    ref: expect.any(Function),
  };
}

function plain(props: InputProps): Record<string, unknown> {
  return { ...props };
}

describe("errors", () => {
  test("starts with the given initial errors, without null and undefined, or with none", () => {
    expect(mountForm({ initialErrors: { a: true, b: true } }).errors).toStrictEqual({
      a: true,
      b: true,
    });
    expect(mountForm().errors).toStrictEqual({});
    expect(
      mountForm({ initialErrors: { a: 1, b: undefined, c: null, d: 2 } }).errors,
    ).toStrictEqual({ a: 1, d: 2 });
  });

  test("setErrors sets the errors without null and undefined", () => {
    const form = mountForm();

    form.setErrors({ a: 1, b: undefined, c: null, d: 2 });
    flush();
    expect(form.errors).toStrictEqual({ a: 1, d: 2 });
    form.setErrors((current) => ({ ...current, e: 3 }));
    flush();
    expect(form.errors).toStrictEqual({ a: 1, d: 2, e: 3 });
  });

  test("clearErrors clears every error", () => {
    const form = mountForm({ initialErrors: { a: 1, b: 2 } });

    form.clearErrors();
    flush();

    expect(form.errors).toStrictEqual({});
  });

  test("clearFieldError clears the error of one field", () => {
    const form = mountForm({ initialErrors: { a: 1, b: 2 } });

    form.clearFieldError("a");
    flush();
    expect(form.errors).toStrictEqual({ b: 2 });
    form.clearFieldError("b");
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("clearFieldError clears an error set in the same tick as another write", () => {
    const set = mountForm({ initialValues: { email: "" } });
    const field = mountForm({ initialValues: { email: "" } });

    set.setValues({ email: "test@example.com" });
    set.setErrors({ email: "Email is taken" });
    set.clearFieldError("email");
    field.setValues({ email: "test@example.com" });
    field.setFieldError("email", "Email is taken");
    field.clearFieldError("email");
    flush();

    expect(set.errors).toStrictEqual({});
    expect(field.errors).toStrictEqual({});
  });

  test("clearing a field with no error notifies no reader", () => {
    const form = mountForm({ initialErrors: { a: 1 } });
    const runs = mount(() => {
      const seen: number[] = [];
      createEffect(
        () => Object.keys(form.errors).length,
        (count) => {
          seen.push(count);
        },
      );
      return seen;
    });

    form.clearFieldError("non-existent");
    form.setFieldError("a", 1);
    flush();

    expect(form.errors).toStrictEqual({ a: 1 });
    expect(runs).toStrictEqual([1]);
  });

  test("setFieldError with null, undefined or false clears the error", () => {
    const form = mountForm({ initialErrors: { a: 1, b: 2, c: 3 } });

    form.setFieldError("a", null);
    form.setFieldError("b", undefined);
    form.setFieldError("c", false);
    form.setFieldError("d", "error");
    flush();

    expect(form.errors).toStrictEqual({ d: "error" });
  });

  test("setFieldValue clears the error of its field unless clearInputErrorOnChange is false", () => {
    const clearing = mountForm({ initialValues: { a: 1, b: 2 }, initialErrors: { a: 1, b: 2 } });
    const keeping = mountForm({
      initialValues: { a: 1 },
      initialErrors: { a: 1 },
      clearInputErrorOnChange: false,
    });

    clearing.setFieldValue("a", 3);
    keeping.setFieldValue("a", 3);
    flush();

    expect(clearing.errors).toStrictEqual({ b: 2 });
    expect(keeping.errors).toStrictEqual({ a: 1 });
  });
});

describe("touched", () => {
  test("accepts initial touched state", () => {
    const form = mountForm({ initialTouched: { a: true, b: false } });

    expect(form.isTouched("a")).toBe(true);
    expect(form.isTouched("b")).toBe(false);
    expect(form.isTouched()).toBe(true);
  });

  test("a field is touched once its value is set", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    expect(form.isTouched("a")).toBe(false);
    expect(form.isTouched()).toBe(false);
    form.setFieldValue("a", 5);
    expect(form.isTouched("a")).toBe(true);
    expect(form.isTouched()).toBe(true);
  });

  test("setTouched sets and resetTouched clears the touched state", () => {
    const form = mountForm();

    form.setTouched({ a: true });
    expect(form.isTouched()).toBe(true);
    expect(form.isTouched("a")).toBe(true);
    form.setTouched((current) => ({ ...current, b: true }));
    expect(form.getTouched()).toStrictEqual({ a: true, b: true });
    form.resetTouched();
    expect(form.isTouched()).toBe(false);
  });

  test("onFocus from getInputProps touches the field", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    form.getInputProps("a").onFocus?.();

    expect(form.isTouched()).toBe(true);
    expect(form.isTouched("a")).toBe(true);
  });

  test("with touchTrigger focus, only focus touches a field", () => {
    const form = mountForm({ initialValues: { a: 1 }, touchTrigger: "focus" });

    form.setFieldValue("a", 5);
    expect(form.isTouched()).toBe(false);
    expect(form.isTouched("a")).toBe(false);
    form.getInputProps("a").onFocus?.();
    expect(form.isTouched()).toBe(true);
  });

  test("isTouched and isDirty update a reader at the flush", () => {
    const form = mountForm({ initialValues: { a: 1 } });
    const seen = mount(() => {
      const read: [boolean, boolean][] = [];
      createEffect(
        () => [form.isTouched("a"), form.isDirty("a")] as [boolean, boolean],
        (status) => {
          read.push(status);
        },
      );
      return read;
    });

    form.setFieldValue("a", 2);
    flush();

    expect(seen).toStrictEqual([
      [false, false],
      [true, true],
    ]);
  });
});

describe("transformValues", () => {
  const transformValues = (values: { a: number; b: string }) => ({
    a: values.a.toString(),
    b: Number(values.b),
  });

  test("transforms the given values, or the form's values when none are given", () => {
    const form = mountForm({ initialValues: { a: 1, b: "2" }, transformValues });

    expect(form.getTransformedValues({ a: 2, b: "3" })).toStrictEqual({ a: "2", b: 3 });
    expect(form.getTransformedValues()).toStrictEqual({ a: "1", b: 2 });
  });

  test("gives the values as they are with no transformValues", () => {
    const form = mountForm({ initialValues: { a: 1, b: "2" } });

    expect(form.getTransformedValues({ a: 2, b: "3" })).toStrictEqual({ a: 2, b: "3" });
    expect(form.getTransformedValues()).toStrictEqual({ a: 1, b: "2" });
  });
});

describe("getInputProps", () => {
  test("gives the value and the error at a root, a nested and a list path", () => {
    expect(
      plain(
        mountForm({
          initialValues: { fruit: "banana" },
          initialErrors: { fruit: "invalid fruit" },
        }).getInputProps("fruit"),
      ),
    ).toStrictEqual(inputProps({ value: "banana", error: "invalid fruit" }));
    expect(
      plain(
        mountForm({
          initialValues: { fruit: { name: "banana" } },
          initialErrors: { "fruit.name": "invalid fruit" },
        }).getInputProps("fruit.name"),
      ),
    ).toStrictEqual(inputProps({ value: "banana", error: "invalid fruit" }));
    expect(
      plain(
        mountForm({
          initialValues: { a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
          initialErrors: { "a.1.b": "error-b" },
        }).getInputProps("a.1.b"),
      ),
    ).toStrictEqual(inputProps({ value: 2, error: "error-b" }));
  });

  test("a checkbox gets checked instead of value, and no error with withError false", () => {
    const form = mountForm({
      initialValues: { fruit: false },
      initialErrors: { fruit: "invalid" },
    });

    const checkbox = form.getInputProps("fruit", { type: "checkbox" });
    const withoutError = form.getInputProps("fruit", { type: "checkbox", withError: false });

    expect(checkbox.checked).toBe(false);
    expect(checkbox.value).toBeUndefined();
    expect(checkbox.error).toBe("invalid");
    expect("error" in withoutError).toBe(false);
  });

  test("a radio is checked when its value matches, and has no onFocus by default", () => {
    const form = mountForm({ initialValues: { color: "red" } });

    const red = form.getInputProps("color", { type: "radio", value: "red" });
    const blue = form.getInputProps("color", { type: "radio", value: "blue" });

    expect([red.checked, red.value, red.onFocus]).toStrictEqual([true, "red", undefined]);
    expect([blue.checked, blue.value]).toStrictEqual([false, "blue"]);
    blue.onChange("blue");
    expect(form.getValues()).toStrictEqual({ color: "blue" });
  });

  test("onChange writes the value at a root, a nested and a list path", () => {
    const form = mountForm({
      initialValues: {
        fruit: true,
        nested: { vegetable: "potato" },
        list: [{ fruit: true }, { fruit: true }],
      },
    });

    form.getInputProps("fruit", { type: "checkbox" }).onChange(false);
    form.getInputProps("nested.vegetable").onChange("carrot");
    form.getInputProps("list.1.fruit", { type: "checkbox" }).onChange(false);

    expect(form.getValues()).toStrictEqual({
      fruit: false,
      nested: { vegetable: "carrot" },
      list: [{ fruit: true }, { fruit: false }],
    });
  });

  test("onFocus is there unless withFocus is false", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    expect(typeof form.getInputProps("a").onFocus).toBe("function");
    expect(form.getInputProps("a", { withFocus: false }).onFocus).toBeUndefined();
  });

  test("onChange and onInput are one handler, and a second call with the same value writes nothing", () => {
    const changes: unknown[] = [];
    const form = mountForm({
      initialValues: { a: "x" },
      onValuesChange: (values) => changes.push(values),
    });
    const props = form.getInputProps("a");
    const runs = mount(() => {
      const seen: unknown[] = [];
      createEffect(
        () => props.value,
        (value) => {
          seen.push(value);
        },
      );
      return seen;
    });

    props.onInput("y");
    props.onChange("y");
    flush();

    expect(props.onChange).toBe(props.onInput);
    expect(changes).toStrictEqual([{ a: "y" }]);
    expect(runs).toStrictEqual(["x", "y"]);
  });

  test("value, checked and error stay live", () => {
    const form = mountForm({ initialValues: { a: "x", b: false } });
    const text = form.getInputProps("a");
    const box = form.getInputProps("b", { type: "checkbox" });

    text.onChange("y");
    box.onChange(true);
    form.setFieldError("a", "wrong");
    flush();

    expect([text.value, text.error, box.checked]).toStrictEqual(["y", "wrong", true]);
  });

  test("onChange reads the value of an input, a checkbox, a textarea and a select from its event", () => {
    const form = mountForm({
      initialValues: { text: "", box: false, area: "", one: "", many: [] },
    });
    const event = (element: Element) => {
      const dispatched: Event[] = [];
      element.addEventListener("change", (change) => dispatched.push(change), { once: true });
      element.dispatchEvent(new Event("change"));
      return dispatched[0];
    };
    disposeOnUnmount(() => document.body.replaceChildren());
    document.body.innerHTML = `
      <input id="text" value="typed">
      <input id="box" type="checkbox" checked>
      <textarea id="area">written</textarea>
      <select id="one"><option>a</option><option selected>b</option></select>
      <select id="many" multiple><option selected>a</option><option>b</option><option selected>c</option></select>`;
    const element = (id: string) => {
      const found = document.getElementById(id);
      if (found === null) throw new Error(`no element has the id ${id}`);
      return found;
    };

    form.getInputProps("text").onChange(event(element("text")));
    form.getInputProps("box", { type: "checkbox" }).onChange(event(element("box")));
    form.getInputProps("area").onChange(event(element("area")));
    form.getInputProps("one").onChange(event(element("one")));
    form.getInputProps("many").onChange(event(element("many")));

    expect(form.getValues()).toStrictEqual({
      text: "typed",
      box: true,
      area: "written",
      one: "b",
      many: ["a", "c"],
    });
  });

  test("onChange ignores an event whose target is not a form control", () => {
    const spy = vi.fn();
    const form = mountForm({
      initialValues: { a: "kept" },
      initialErrors: { a: "wrong" },
      onValuesChange: spy,
    });
    const event = (target: EventTarget) => {
      const dispatched: Event[] = [];
      target.addEventListener("change", (change) => dispatched.push(change), { once: true });
      target.dispatchEvent(new Event("change"));
      return dispatched[0];
    };
    const div = document.createElement("div");
    Object.defineProperty(div, "value", { value: "from a div" });

    form.getInputProps("a").onChange(event(div));
    form.getInputProps("a").onChange(event(new EventTarget()));
    form.getInputProps("a").onChange(new Event("change"));

    expect(form.getValues()).toStrictEqual({ a: "kept" });
    expect(form.isTouched("a")).toBe(false);
    expect(form.getInputProps("a").error).toBe("wrong");
    expect(spy).not.toHaveBeenCalled();
  });

  test("onChange gives a radio's own value unless radio props name one, and the text of any other control", () => {
    const form = mountForm<{ a: unknown }>({ initialValues: { a: "" } });
    const heard = (type: string, props: { onInput: (event: Event) => void }) => {
      const input = Object.assign(document.createElement("input"), { type, value: "own" });
      input.addEventListener("input", props.onInput, { once: true });
      input.dispatchEvent(new Event("input"));
      return form.getValues().a;
    };
    const named = form.getInputProps("a", { type: "radio", value: 1 });

    expect(heard("radio", form.getInputProps("a"))).toBe("own");
    expect(heard("radio", form.getInputProps("a", { type: "input", value: 1 }))).toBe("own");
    expect(heard("radio", named)).toBe(1);
    expect(heard("text", named)).toBe("own");
  });

  test("onChange with a function gives it the current value", () => {
    const form = mountForm({ initialValues: { count: 1 } });

    form.getInputProps("count").onChange((count: number) => count + 1);

    expect(form.getValues()).toStrictEqual({ count: 2 });
  });

  test("data-path is the path, after the form's name when it has one", () => {
    expect(mountForm({ initialValues: { a: 1 } }).getInputProps("a")["data-path"]).toBe("a");
    expect(
      mountForm({ name: "login", initialValues: { a: 1 } }).getInputProps("a")["data-path"],
    ).toBe("login-a");
  });
});

describe("enhanceGetInputProps", () => {
  test("can override and add props, per field", () => {
    const form = mountForm({
      initialValues: { fruit: "banana", vegetable: "carrot" },
      enhanceGetInputProps: ({ field }) => (field === "fruit" ? { test: "apple" } : {}),
    });
    const all = mountForm({
      initialValues: { fruit: "banana" },
      enhanceGetInputProps: () => ({ readOnly: true, value: "replaced" }),
    });

    expect(plain(form.getInputProps("fruit"))).toStrictEqual(
      inputProps({ value: "banana", test: "apple" }),
    );
    expect(plain(form.getInputProps("vegetable"))).toStrictEqual(inputProps({ value: "carrot" }));
    expect(plain(all.getInputProps("fruit"))).toStrictEqual(
      inputProps({ value: "replaced", readOnly: true }),
    );
  });

  test("can read the form, the options and the input props", () => {
    const form = mountForm({
      initialValues: { fruit: "banana", vegetable: "carrot" },
      enhanceGetInputProps: ({ form: enhanced, options, inputProps: props }) => ({
        readOnly: !enhanced.initialized,
        option: options.option,
        isBanana: props.value === "banana",
      }),
    });

    expect(plain(form.getInputProps("fruit"))).toStrictEqual(
      inputProps({ value: "banana", readOnly: true, option: undefined, isBanana: true }),
    );
    form.initialize({ fruit: "apple", vegetable: "carrot" });
    flush();
    expect(plain(form.getInputProps("vegetable", { option: 1 }))).toStrictEqual(
      inputProps({ value: "carrot", readOnly: false, option: 1, isBanana: false }),
    );
  });
});
