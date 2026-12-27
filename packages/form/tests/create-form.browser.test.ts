import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
import { mountForm } from "#/tests/support/harness.ts";

describe("values", () => {
  test("sets the given initial values", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    expect(form.values).toStrictEqual({ a: 1, b: 2 });
    expect(form.getValues()).toStrictEqual({ a: 1, b: 2 });
  });

  test("starts with no values when no initial values are given", () => {
    const form = mountForm<{ a?: number }>();

    expect(form.values).toStrictEqual({});
    expect(form.getValues()).toStrictEqual({});
  });

  test("setValues writes values after initial values", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    form.setValues({ a: 3, b: 4 });

    expect(form.getValues()).toStrictEqual({ a: 3, b: 4 });
    flush();
    expect(form.values).toStrictEqual({ a: 3, b: 4 });
  });

  test("setValues writes values with no initial values", () => {
    const form = mountForm<{ a?: number; b?: number }>();

    form.setValues({ a: 3, b: 4 });
    flush();

    expect(form.values).toStrictEqual({ a: 3, b: 4 });
  });

  test("calls onValuesChange when setValues is given values, a function or a partial", () => {
    const spy = vi.fn();
    const form = mountForm({ initialValues: { a: 1, b: 2 }, onValuesChange: spy });

    form.setValues({ a: 3, b: 4 });
    expect(spy).toHaveBeenLastCalledWith({ a: 3, b: 4 }, { a: 1, b: 2 });
    form.setValues((current) => ({ ...current, a: 5 }));
    expect(spy).toHaveBeenLastCalledWith({ a: 5, b: 4 }, { a: 3, b: 4 });
    form.setValues({ b: 6 });
    expect(spy).toHaveBeenLastCalledWith({ a: 5, b: 6 }, { a: 5, b: 4 });
  });

  test("calls onValuesChange when setFieldValue is called", () => {
    const spy = vi.fn();
    const form = mountForm({ initialValues: { a: 1, b: 2 }, onValuesChange: spy });

    form.setFieldValue("a", 3);

    expect(spy).toHaveBeenCalledWith({ a: 3, b: 2 }, { a: 1, b: 2 });
  });

  test("setFieldValue of undefined on a field the values do not hold changes nothing", () => {
    const spy = vi.fn();
    const form = mountForm<{ name: string; nickname?: string }>({
      initialValues: { name: "a" },
      onValuesChange: spy,
    });

    form.setFieldValue("nickname", undefined);

    expect(form.getValues()).toStrictEqual({ name: "a" });
    expect(form.isDirty()).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  test("setValues clears errors unless clearInputErrorOnChange is false", () => {
    const clearing = mountForm<{ a?: number; b?: number }>({ initialErrors: { a: 1, b: 2 } });
    const keeping = mountForm<{ a?: number; b?: number }>({
      initialErrors: { a: 1, b: 2 },
      clearInputErrorOnChange: false,
    });

    clearing.setValues({ a: 1, b: 2 });
    keeping.setValues({ a: 1, b: 2 });
    flush();

    expect(clearing.errors).toStrictEqual({});
    expect(keeping.errors).toStrictEqual({ a: 1, b: 2 });
  });

  test("setValues clears the errors of the fields it sets and of what is inside them, and keeps the others", () => {
    const form = mountForm<Record<string, unknown>>({
      initialValues: { address: { city: "", rooms: [] }, addressee: "", name: "" },
      initialErrors: {
        address: "Incomplete",
        "address.city": "Required",
        "address.rooms.0": "Taken",
        addressee: "Required",
        name: "Required",
      },
    });

    form.setValues({});
    flush();
    expect(Object.keys(form.errors)).toHaveLength(5);

    form.setValues((values) => ({ address: values.address }));
    flush();
    expect({ ...form.errors }).toStrictEqual({ addressee: "Required", name: "Required" });
  });

  test("setFieldValue clears the errors of its field and of what is inside it, and keeps the others", () => {
    const initialErrors = {
      address: "Incomplete",
      "address.city": "Required",
      "address.zip": "Required",
      addressee: "Required",
    };
    const initialValues = { address: { city: "", zip: "" }, addressee: "" };
    const inside = mountForm({ initialValues, initialErrors });
    const whole = mountForm({ initialValues, initialErrors });
    const keeping = mountForm({ initialValues, initialErrors, clearInputErrorOnChange: false });

    inside.setFieldValue("address.city", "Lyon");
    whole.setFieldValue("address", { city: "Lyon", zip: "69001" });
    keeping.setFieldValue("address", { city: "Lyon", zip: "69001" });
    flush();

    expect({ ...inside.errors }).toStrictEqual({
      address: "Incomplete",
      "address.zip": "Required",
      addressee: "Required",
    });
    expect({ ...whole.errors }).toStrictEqual({ addressee: "Required" });
    expect({ ...keeping.errors }).toStrictEqual(initialErrors);
  });

  test("setFieldValue leaves the errors inside a field that validates on change", () => {
    const form = mountForm({
      initialValues: { address: { city: "" } },
      initialErrors: { address: "Incomplete", "address.city": "Required" },
      validateInputOnChange: ["address"],
      validate: () => ({}),
    });

    form.setFieldValue("address", { city: "Lyon" });
    flush();

    expect({ ...form.errors }).toStrictEqual({ "address.city": "Required" });
  });

  test("setValues merges a partial into the values", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    form.setValues({ a: 3 });

    expect(form.getValues()).toStrictEqual({ a: 3, b: 2 });
  });

  test("setFieldValue writes at a root, a composite, a list and a mixed path", () => {
    const form = mountForm({
      initialValues: { a: 1, b: { d: 2, c: { e: 1 } }, list: [{ x: 1 }, { x: { y: 2 } }] },
    });

    form.setFieldValue("a", 10);
    form.setFieldValue("b.c.e", 20);
    form.setFieldValue("b.d", 30);
    form.setFieldValue("list.0.x", 40);
    form.setFieldValue("list.1.x.y", 50);

    expect(form.getValues()).toStrictEqual({
      a: 10,
      b: { d: 30, c: { e: 20 } },
      list: [{ x: 40 }, { x: { y: 50 } }],
    });
  });

  test("setFieldValue with a function gives it the value staged before it in the same tick", () => {
    const form = mountForm({ initialValues: { a: { d: 2, b: { c: 1 } } } });

    form.setFieldValue("a.b.c", (previous) => previous + 1);
    form.setFieldValue("a.b.c", (previous) => previous + 1);

    expect(form.getValues()).toStrictEqual({ a: { d: 2, b: { c: 3 } } });
    flush();
    expect(form.values.a.b.c).toBe(3);
  });

  test("setFieldValue does not pollute Object.prototype through __proto__ or constructor.prototype", () => {
    const form = mountForm({ initialValues: { name: "" } });

    form.setFieldValue("__proto__.polluted", "YES");
    form.setFieldValue("constructor.prototype.polluted", "YES");

    expect(Reflect.get({}, "polluted")).toBeUndefined();
    expect(form.getValues()).toStrictEqual({ name: "" });
  });

  test("form.values updates at the flush while getValues is exact at once", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    form.setFieldValue("a", 2);

    expect(form.getValues().a).toBe(2);
    expect(form.values.a).toBe(1);
    flush();
    expect(form.values.a).toBe(2);
  });

  test("a write never changes the initial values object it was given", () => {
    const initialValues = { a: 1, list: [{ b: 1 }] };
    const form = mountForm({ initialValues });

    form.setFieldValue("list.0.b", 2);
    form.insertListItem("list", { b: 3 });
    flush();

    expect(initialValues).toStrictEqual({ a: 1, list: [{ b: 1 }] });
  });
});

describe("dirty state after the initial values change", () => {
  test("setInitialValues compares a written field with its new initial value", () => {
    const form = mountForm({ initialValues: { a: 1, b: 1 } });

    form.setFieldValue("a", 2);
    form.setInitialValues({ a: 2, b: 1 });

    expect(form.isDirty()).toBe(false);
    expect(form.getDirty()).toStrictEqual({ a: false });
    form.setInitialValues({ a: 2, b: 5 });
    expect(form.isDirty("b")).toBe(true);
    expect(form.getDirty()).toStrictEqual({ a: false, b: true });
  });

  test("setInitialValues compares a nested field and a list again", () => {
    const form = mountForm({ initialValues: { user: { name: "a" }, tags: ["x"] } });

    form.setFieldValue("user.name", "b");
    form.insertListItem("tags", "y");
    form.setInitialValues({ user: { name: "b" }, tags: ["x", "y"] });

    expect(form.isDirty()).toBe(false);
    expect(form.getDirty()).toStrictEqual({ "user.name": false, tags: false });
  });

  test("the first initialize compares every field with the values it gives", () => {
    const form = mountForm<{ a: number; b?: number }>({ initialValues: { a: 1, b: 1 } });
    const partly = mountForm<{ a: number; b?: number }>({ initialValues: { a: 1, b: 1 } });

    form.setFieldValue("a", 2);
    form.initialize({ a: 3, b: 4 });
    partly.initialize({ a: 3 });

    expect(form.isDirty()).toBe(false);
    expect(partly.isDirty()).toBe(true);
    expect(partly.getDirty()).toStrictEqual({ b: true });
  });

  test("a flag the app set stays until its field, a parent or a child is written", () => {
    const form = mountForm({
      initialValues: { a: 1, b: 1, user: { name: "a" } },
      initialDirty: { a: true, "user.name": true },
    });
    const again = () => {
      form.setInitialValues({ ...form.getValues() });
      return form.getDirty();
    };

    expect(again()).toStrictEqual({ a: true, "user.name": true });
    form.setFieldValue("a", 1);
    form.setFieldValue("user", { name: "a" });
    expect(again()).toStrictEqual({ a: false, user: false });
    form.setDirty({ a: true });
    expect(again()).toStrictEqual({ a: true });
    form.setDirty((flags) => ({ ...flags, b: true }));
    expect(again()).toStrictEqual({ a: true, b: true });
    form.resetDirty();
    expect(again()).toStrictEqual({});
  });

  test("setDirty with a function keeps the flag of a write it leaves as it was", () => {
    const form = mountForm({ initialValues: { a: 1, b: 1 } });

    form.setFieldValue("a", 2);
    form.setDirty((flags) => ({ ...flags, b: true }));
    form.setInitialValues({ a: 2, b: 1 });

    expect(form.getDirty()).toStrictEqual({ a: false, b: true });
  });
});

describe("initialize", () => {
  test("sets values and the snapshot once, then only clears errors", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    form.initialize({ a: 3, b: 4 });
    flush();

    expect(form.getValues()).toStrictEqual({ a: 3, b: 4 });
    expect(form.initialized).toBe(true);
    expect(form.getInitialValues()).toStrictEqual({ a: 3, b: 4 });

    form.setValues({ a: 1, b: 2 });
    form.setFieldError("a", "error");
    form.initialize({ a: 5, b: 6 });
    flush();

    expect(form.getValues()).toStrictEqual({ a: 1, b: 2 });
    expect(form.getInitialValues()).toStrictEqual({ a: 3, b: 4 });
    expect({ ...form.errors }).toStrictEqual({});
  });

  test("calls onValuesChange only the first time", () => {
    const spy = vi.fn();
    const form = mountForm({ initialValues: { a: 1 }, onValuesChange: spy });

    form.initialize({ a: 2 });
    form.initialize({ a: 3 });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({ a: 2 }, { a: 1 });
  });
});

describe("reset", () => {
  test("resets errors and values", () => {
    const form = mountForm<Record<string, number>>({
      initialErrors: { a: 1, b: 2 },
      initialValues: { c: 3, d: 4 },
    });

    form.setValues({ c: 5, d: 6 });
    form.setErrors({ a: 7, b: 8 });
    flush();
    expect(form.getValues()).toStrictEqual({ c: 5, d: 6 });
    expect(form.errors).toStrictEqual({ a: 7, b: 8 });

    form.reset();
    flush();
    expect({ ...form.errors }).toStrictEqual({});
    expect(form.getValues()).toStrictEqual({ c: 3, d: 4 });
  });

  test("resets touched and dirty state", () => {
    const form = mountForm({
      initialValues: { a: 1 },
      initialDirty: { a: true },
      initialTouched: { a: true },
    });

    expect(form.isDirty()).toBe(true);
    expect(form.isTouched()).toBe(true);
    form.reset();
    expect(form.isDirty()).toBe(false);
    expect(form.isTouched()).toBe(false);
  });

  test("drops values added after the start", () => {
    const form = mountForm<{ a: number; b?: number; c?: number }>({
      initialValues: { a: 1, b: 2 },
    });

    form.setFieldValue("c", 3);
    expect(form.isDirty()).toBe(true);
    expect(form.getValues()).toStrictEqual({ a: 1, b: 2, c: 3 });

    form.reset();
    expect(form.isDirty()).toBe(false);
    expect(form.getValues()).toStrictEqual({ a: 1, b: 2 });
  });

  test("returns to initial values set with setInitialValues", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    form.setValues({ a: 100, b: 200 });
    form.setInitialValues({ a: 3, b: 4 });
    form.reset();

    expect(form.getValues()).toStrictEqual({ a: 3, b: 4 });
  });

  test("form.values shows the initial list after a read, a reorder and a reset", () => {
    const form = mountForm({ initialValues: { tags: ["", "a"] } });
    flush();
    expect(form.values.tags).toStrictEqual(["", "a"]);

    form.reorderListItem("tags", { from: 0, to: 1 });
    form.reset();
    flush();

    expect(form.values.tags).toStrictEqual(["", "a"]);
  });
});

describe("resetField", () => {
  test("returns one field to its initial value and leaves a field with none alone", () => {
    const form = mountForm<{ a: number; b: number; c?: number }>({
      initialValues: { a: 1, b: 2 },
    });

    form.setFieldValue("a", 10);
    expect(form.getValues()).toStrictEqual({ a: 10, b: 2 });
    form.resetField("a");
    expect(form.getValues()).toStrictEqual({ a: 1, b: 2 });
    form.setFieldValue("b", 20);
    form.resetField("b");
    form.resetField("c");
    flush();

    expect(form.values).toStrictEqual({ a: 1, b: 2 });
  });

  test("clears the dirty state of the field and keeps that of other fields", () => {
    const form = mountForm({ initialValues: { a: "x", b: "y" } });

    form.setFieldValue("a", "changed");
    expect(form.isDirty("a")).toBe(true);
    form.resetField("a");
    expect(form.getValues().a).toBe("x");
    expect(form.isDirty("a")).toBe(false);
    expect(form.isDirty()).toBe(false);

    form.setFieldValue("a", "changed");
    form.setFieldValue("b", "changed");
    form.resetField("a");
    expect(form.isDirty("a")).toBe(false);
    expect(form.isDirty("b")).toBe(true);
    expect(form.isDirty()).toBe(true);
  });

  test("returns a field to an initial value that is undefined, and leaves a path with none", () => {
    const form = mountForm<{ person: { nickname?: string; title?: string } }>({
      initialValues: { person: { nickname: undefined } },
    });

    form.setFieldValue("person.nickname", "Bob");
    form.setFieldValue("person.title", "Dr");
    form.resetField("person.nickname");
    form.resetField("person.title");

    expect(form.getValues()).toStrictEqual({ person: { nickname: undefined, title: "Dr" } });
    expect(form.isDirty("person.nickname")).toBe(false);
  });
});

describe("dirty", () => {
  test("accepts initial dirty state", () => {
    const form = mountForm({ initialDirty: { a: true, b: false } });

    expect(form.isDirty("a")).toBe(true);
    expect(form.isDirty("b")).toBe(false);
    expect(form.isDirty()).toBe(true);
  });

  test("a field is dirty while its value differs from the initial one", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    expect(form.isDirty("a")).toBe(false);
    form.setFieldValue("a", 5);
    expect(form.isDirty("a")).toBe(true);
    expect(form.isDirty()).toBe(true);
    form.setFieldValue("a", 1);
    expect(form.isDirty("a")).toBe(false);
    expect(form.isDirty()).toBe(false);
  });

  test("setDirty sets the dirty state", () => {
    const form = mountForm();

    expect(form.isDirty()).toBe(false);
    form.setDirty({ a: true });
    expect(form.isDirty()).toBe(true);
    expect(form.isDirty("a")).toBe(true);
    form.setDirty((current) => ({ ...current, b: true }));
    expect(form.getDirty()).toStrictEqual({ a: true, b: true });
  });

  test("isDirty of a dotted path reads the flag set for exactly that path", () => {
    const form = mountForm({
      initialValues: { address: { city: "Kyoto", zip: "600" } },
      initialDirty: { "address.zip": true },
    });
    const dirty = () => [
      form.isDirty(),
      form.isDirty("address"),
      form.isDirty("address.city"),
      form.isDirty("address.zip"),
    ];

    expect(dirty()).toStrictEqual([true, false, false, true]);
    form.setDirty({ "address.city": true });
    expect(dirty()).toStrictEqual([true, false, true, false]);
    form.setFieldValue("address.city", "Osaka");
    form.setDirty({ "address.city": false });
    expect(dirty()).toStrictEqual([false, true, false, false]);
    form.setFieldValue("address.city", "Nara");
    expect(dirty()).toStrictEqual([true, true, true, false]);
    form.resetDirty();
    expect(dirty()).toStrictEqual([false, false, false, false]);
  });

  test("an instance with private fields is dirty after a write to its public field, and clean once it is restored", () => {
    class Money {
      currency = "JPY";
      readonly #cents = 1;
      valueOf(): number {
        return this.#cents;
      }
    }
    const form = mountForm({ initialValues: { price: new Money() } });

    form.setFieldValue("price.currency", "USD");
    expect([form.isDirty("price"), form.isDirty()]).toStrictEqual([true, true]);
    form.setFieldValue("price.currency", "JPY");
    expect([form.isDirty("price"), form.isDirty()]).toStrictEqual([false, false]);
  });

  test("isDirty of the empty path answers for the field of that name", () => {
    const form = mountForm({ initialValues: { "": "a", name: "a" } });

    form.setFieldValue("name", "b");
    expect([form.isDirty(), form.isDirty("")]).toStrictEqual([true, false]);
    form.setFieldValue("", "b");
    expect(form.isDirty("")).toBe(true);
  });

  test("resetDirty clears the dirty state and takes the current values as initial", () => {
    const overridden = mountForm({ initialDirty: { a: true } });
    overridden.resetDirty();
    expect(overridden.isDirty()).toBe(false);

    const form = mountForm({ initialValues: { a: 1, b: 2 } });
    form.setFieldValue("a", 3);
    expect(form.isDirty()).toBe(true);
    form.resetDirty();
    expect(form.isDirty()).toBe(false);
    form.setFieldValue("a", 1);
    expect(form.isDirty()).toBe(true);
    form.setFieldValue("a", 3);
    expect(form.isDirty()).toBe(false);
  });

  test("resetDirty merges the values it is given into the new initial values", () => {
    const partial = mountForm<{ a: number; b?: number }>({ initialValues: { a: 1, b: 2 } });
    partial.setValues({ a: 2 });
    partial.resetDirty({ a: 2 });
    expect(partial.isDirty()).toBe(false);

    const changed = mountForm({ initialValues: { a: 1, b: 2 } });
    changed.resetDirty({ a: 2, b: 2 });
    expect(changed.isDirty()).toBe(true);
  });

  test("a list is dirty while one of its items is", () => {
    const form = mountForm({ initialValues: { a: [{ b: 1 }, { b: 2 }] } });

    form.setFieldValue("a.0", { b: 3 });
    expect(form.isDirty("a.0")).toBe(true);
    expect(form.isDirty("a")).toBe(true);
    form.setFieldValue("a", [{ b: 1 }, { b: 2 }]);
    expect(form.isDirty("a.0")).toBe(false);
    expect(form.isDirty("a")).toBe(false);
    form.insertListItem("a", { b: 3 });
    expect(form.isDirty("a.2")).toBe(true);
    expect(form.isDirty("a")).toBe(true);
    form.removeListItem("a", 2);
    expect(form.isDirty("a.2")).toBe(false);
    expect(form.isDirty("a")).toBe(false);
  });

  test("list changes stay dirty when an unrelated field is restored", () => {
    const form = mountForm({ initialValues: { rows: [1, 2], name: "x" } });

    form.insertListItem("rows", 3);
    form.setFieldValue("name", "changed");
    form.setFieldValue("name", "x");
    expect(form.isDirty()).toBe(true);
    form.removeListItem("rows", 2);
    expect(form.isDirty()).toBe(false);
    form.removeListItem("rows", 0);
    expect(form.isDirty()).toBe(true);
    form.insertListItem("rows", 1, 0);
    expect(form.isDirty()).toBe(false);
    form.reorderListItem("rows", { from: 0, to: 1 });
    expect(form.isDirty()).toBe(true);
    form.reorderListItem("rows", { from: 1, to: 0 });
    expect(form.isDirty()).toBe(false);
  });

  test("a list is clean again when each changed row is restored", () => {
    const rows = [{ name: "one" }, { name: "two" }];
    const form = mountForm({ initialValues: { rows, name: "x" } });

    form.setFieldValue("name", "x");
    form.replaceListItem("rows", 0, { name: "changed" });
    form.replaceListItem("rows", 1, { name: "changed" });
    expect(form.isDirty()).toBe(true);
    form.setFieldValue("rows.0", rows[0]);
    expect(form.isDirty("rows")).toBe(true);
    form.setFieldValue("rows.1.name", "two");
    expect(form.isDirty("rows")).toBe(false);
    expect(form.isDirty()).toBe(false);
    form.replaceListItem("rows", 0, { name: "changed" });
    form.resetField("rows.0");
    expect(form.isDirty()).toBe(false);
  });

  test("setValues recalculates dirty state, back to clean when values return to initial", () => {
    const form = mountForm({ initialValues: { a: "x", b: "y" } });

    form.setFieldValue("a", "changed");
    form.setFieldValue("a", "x");
    expect(form.isDirty("a")).toBe(false);
    form.setValues({ a: "demo", b: "demo" });
    expect(form.isDirty("a")).toBe(true);
    expect(form.isDirty("b")).toBe(true);
    expect(form.isDirty()).toBe(true);
    form.setValues((current) => ({ ...current, a: "x", b: "y" }));
    expect(form.isDirty("a")).toBe(false);
    expect(form.isDirty()).toBe(false);
  });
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
  const form = mountForm<{ a: string }>({ initialValues: { a: "" }, onValuesChange });
  form.setFieldValue("a", "b");
  onValuesChange.mockClear();

  form.reset();

  expect(onValuesChange.mock.calls).toStrictEqual([[{ a: "" }, { a: "b" }]]);
});

test("a form named by the empty string is a form with no name", () => {
  const form = mountForm<{ a: string }>({ name: "", initialValues: { a: "" } });

  expect(form.getInputProps("a")["data-path"]).toBe("a");
});

test("onSubmit and onReset run with no event", () => {
  const form = mountForm<{ a: string }>({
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
] as const)("onChange stores %s as the value", (_name, value) => {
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

test("a write to the empty object the app gave as an initial value does not show in the form", () => {
  const initialValues: { meta: Record<string, string> } = { meta: {} };
  const form = mountForm({ initialValues });

  initialValues.meta.a = "written outside";

  expect(form.values).toStrictEqual({ meta: {} });
});

test("a list holds NaN, as an empty number input gives", () => {
  const form = mountForm({ initialValues: { sizes: [1, Number.NaN] } });

  form.setFieldValue("sizes.0", Number.NaN);
  flush();

  expect(form.values.sizes).toStrictEqual([Number.NaN, Number.NaN]);
});

test("a list works in a browser whose iterators have no filter", () => {
  const prototype: object = Object.getPrototypeOf(Object.getPrototypeOf([].keys()));
  const filter = Object.getOwnPropertyDescriptor(prototype, "filter");
  Reflect.deleteProperty(prototype, "filter");
  try {
    const form = mountForm({ initialValues: { tags: ["a"] } });
    form.insertListItem("tags", "b");
    flush();
    expect(form.values.tags).toStrictEqual(["a", "b"]);
  } finally {
    if (filter !== undefined) Object.defineProperty(prototype, "filter", filter);
  }
});
