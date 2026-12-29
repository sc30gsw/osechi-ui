import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
import { mountForm } from "#/tests/support/harness.ts";

describe("insertListItem", () => {
  test("appends with no index and inserts at an index, in a root and a nested list", () => {
    const form = mountForm({
      initialValues: { a: [{ b: 1 }, { b: 2 }], c: [{ d: [{ e: 1 }, { e: 2 }] }] },
    });

    form.insertListItem("a", { b: 3 });
    form.insertListItem("a", { b: 4 }, 1);
    form.insertListItem("c.0.d", { e: 3 }, 1);

    expect(form.getValues()).toStrictEqual({
      a: [{ b: 1 }, { b: 4 }, { b: 2 }, { b: 3 }],
      c: [{ d: [{ e: 1 }, { e: 3 }, { e: 2 }] }],
    });
  });

  test("consecutive inserts in one tick each see the one before", () => {
    const form = mountForm({ initialValues: { a: [{ b: 1 }, { b: 2 }] } });

    form.insertListItem("a", { b: 3 });
    form.insertListItem("a", { b: 4 });
    form.insertListItem("a", { b: 5 });
    flush();

    expect(form.values.a).toStrictEqual([{ b: 1 }, { b: 2 }, { b: 3 }, { b: 4 }, { b: 5 }]);
  });

  test("an appended row takes no error or touched flag that was kept for its index", () => {
    const form = mountForm({
      initialValues: { a: [{ b: 1 }] },
      initialErrors: { "a.0.b": "error-1", "a.1.b": "stale" },
      initialTouched: { "a.1.b": true },
    });

    form.insertListItem("a", { b: 2 });
    flush();

    expect(form.errors).toStrictEqual({ "a.0.b": "error-1", "a.2.b": "stale" });
    expect(form.isTouched("a.1.b")).toBe(false);
  });

  test("shifts the errors and touched state of the items after the index", () => {
    const form = mountForm({
      initialValues: { name: "", a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
      initialErrors: {
        name: "name-error",
        "a.0.b": "error-1",
        "a.1.b": "error-2",
        "a.2.b": "error-3",
      },
      initialTouched: { "a.1.b": true },
    });

    form.insertListItem("a", { b: 3 }, 1);
    flush();

    expect(form.errors).toStrictEqual({
      name: "name-error",
      "a.0.b": "error-1",
      "a.2.b": "error-2",
      "a.3.b": "error-3",
    });
    expect([form.isTouched("a.1.b"), form.isTouched("a.2.b")]).toStrictEqual([false, true]);
  });

  test("calls onValuesChange", () => {
    const spy = vi.fn();
    const form = mountForm({ onValuesChange: spy, initialValues: { a: [{ b: 1 }, { b: 2 }] } });

    form.insertListItem("a", { b: 3 }, 1);

    expect(spy).toHaveBeenCalledWith(
      { a: [{ b: 1 }, { b: 3 }, { b: 2 }] },
      { a: [{ b: 1 }, { b: 2 }] },
    );
  });
});

describe("removeListItem", () => {
  test("removes the item at an index of a root and a nested list", () => {
    const form = mountForm({
      initialValues: {
        a: [{ b: 1 }, { b: 2 }, { b: 3 }],
        c: [{ d: [{ e: [{ f: 1 }, { f: 2 }, { f: 3 }] }, { e: [{ f: 1 }, { f: 2 }, { f: 3 }] }] }],
      },
    });

    form.removeListItem("a", 1);
    form.removeListItem("c.0.d.1.e", 1);

    expect(form.getValues()).toStrictEqual({
      a: [{ b: 1 }, { b: 3 }],
      c: [{ d: [{ e: [{ f: 1 }, { f: 2 }, { f: 3 }] }, { e: [{ f: 1 }, { f: 3 }] }] }],
    });
  });

  test("a path that is not a list changes nothing and calls nothing", () => {
    const spy = vi.fn();
    const form = mountForm({ initialValues: { a: [{ b: 1 }] }, onValuesChange: spy });

    form.removeListItem("does.not.exist", 1);

    expect(form.getValues()).toStrictEqual({ a: [{ b: 1 }] });
    expect(spy).not.toHaveBeenCalled();
  });

  test("drops the removed item's errors and touched state and shifts the rest", () => {
    const objects = mountForm({
      initialValues: { name: "", a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
      initialErrors: {
        name: "name-error",
        "a.0.b": "error-1",
        "a.1.b": "error-2",
        "a.2.b": "error-3",
      },
      initialTouched: { "a.1.b": true },
    });
    const primitives = mountForm({
      initialValues: { name: "", a: ["x", "y", "z"] },
      initialErrors: { name: "name-error", "a.0": "error-1", "a.1": "error-2", "a.2": "error-3" },
    });

    objects.removeListItem("a", 1);
    primitives.removeListItem("a", 1);
    flush();

    expect(objects.errors).toStrictEqual({
      name: "name-error",
      "a.0.b": "error-1",
      "a.1.b": "error-3",
    });
    expect(objects.isTouched("a")).toBe(false);
    expect(primitives.errors).toStrictEqual({
      name: "name-error",
      "a.0": "error-1",
      "a.1": "error-3",
    });
  });

  test("keeps the errors and dirty state of fields outside the list", () => {
    const form = mountForm({
      initialValues: {
        items: [{ name: "first" }, { name: "second" }],
        lineitems: [{ name: "other" }],
        billing: { items: [{ name: "nested" }] },
      },
      initialErrors: {
        "items.0.name": "removed-error",
        "items.1.name": "remaining-error",
        "lineitems.0.name": "other-error",
        "billing.items.0.name": "nested-error",
      },
      initialDirty: {
        "items.0.name": true,
        "lineitems.0.name": true,
        "billing.items.0.name": true,
      },
    });

    form.removeListItem("items", 0);
    flush();

    expect(form.errors).toStrictEqual({
      "items.0.name": "remaining-error",
      "lineitems.0.name": "other-error",
      "billing.items.0.name": "nested-error",
    });
    expect(form.getDirty()).toStrictEqual({
      items: true,
      "lineitems.0.name": true,
      "billing.items.0.name": true,
    });
  });

  test("calls onValuesChange", () => {
    const spy = vi.fn();
    const form = mountForm({
      onValuesChange: spy,
      initialValues: { a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
    });

    form.removeListItem("a", 1);

    expect(spy).toHaveBeenCalledWith(
      { a: [{ b: 1 }, { b: 3 }] },
      { a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
    );
  });
});

describe("reorderListItem", () => {
  test("moves an item in a root and a nested list", () => {
    const form = mountForm({
      initialValues: {
        a: [{ b: 1 }, { b: 2 }, { b: 3 }],
        c: [{ d: [{ e: 1 }, { e: 2 }, { e: 3 }] }, { d: [{ e: 4 }, { e: 5 }, { e: 6 }] }],
      },
    });

    form.reorderListItem("a", { from: 2, to: 0 });
    form.reorderListItem("c.1.d", { from: 1, to: 0 });

    expect(form.getValues()).toStrictEqual({
      a: [{ b: 3 }, { b: 1 }, { b: 2 }],
      c: [{ d: [{ e: 1 }, { e: 2 }, { e: 3 }] }, { d: [{ e: 5 }, { e: 4 }, { e: 6 }] }],
    });
  });

  test.each([
    { from: 0, to: 2, order: ["B", "C", "A", "D"] },
    { from: 2, to: 0, order: ["C", "A", "B", "D"] },
    { from: 0, to: 1, order: ["B", "A", "C", "D"] },
    { from: 1, to: 1, order: ["A", "B", "C", "D"] },
  ])(
    "row errors and touched state move with the values from $from to $to",
    ({ from, to, order }) => {
      const ids = ["A", "B", "C", "D"];
      const form = mountForm({
        initialValues: { items: ids.map((id) => ({ id, name: id, nested: { value: id } })) },
        initialErrors: {
          ...Object.fromEntries(
            ids.flatMap((id, index) => [
              [`items.${index}`, `${id} row`],
              [`items.${index}.name`, `${id} name`],
              [`items.${index}.nested.value`, `${id} nested`],
            ]),
          ),
          unrelated: "Other error",
        },
        initialTouched: { "items.0.name": true },
      });

      form.reorderListItem("items", { from, to });
      flush();

      expect(form.getValues().items.map((item) => item.id)).toStrictEqual(order);
      for (const [index, id] of order.entries()) {
        expect(form.getInputProps(`items.${index}`).error).toBe(`${id} row`);
        expect(form.getInputProps(`items.${index}.name`).error).toBe(`${id} name`);
        expect(form.getInputProps(`items.${index}.nested.value`).error).toBe(`${id} nested`);
        expect(form.isTouched(`items.${index}.name`)).toBe(id === "A");
      }
      expect(form.errors.unrelated).toBe("Other error");
    },
  );

  test.each([
    { from: 0, to: 2, order: ["B", "C", "A"], errors: ["B error", undefined, undefined] },
    { from: 2, to: 0, order: ["C", "A", "B"], errors: [undefined, undefined, "B error"] },
  ])("sparse nested errors move from $from to $to", ({ from, to, order, errors }) => {
    const form = mountForm({
      initialValues: { group: { items: [{ name: "A" }, { name: "B" }, { name: "C" }] } },
      initialErrors: { "group.items.1.name": "B error", "group.other.1.name": "Other error" },
    });

    form.reorderListItem("group.items", { from, to });
    flush();

    expect(form.getValues().group.items.map((item) => item.name)).toStrictEqual(order);
    expect(
      order.map((_, index) => form.getInputProps(`group.items.${index}.name`).error),
    ).toStrictEqual(errors);
    expect(form.getInputProps("group.other.1.name").error).toBe("Other error");
  });

  test("calls onValuesChange", () => {
    const spy = vi.fn();
    const form = mountForm({ onValuesChange: spy, initialValues: { a: [1, 2, 3] } });

    form.reorderListItem("a", { from: 1, to: 0 });

    expect(spy).toHaveBeenCalledWith({ a: [2, 1, 3] }, { a: [1, 2, 3] });
  });
});

describe("an index that counts from the end", () => {
  test("inserts and reorders as splice does, and errors and touched state follow the rows", () => {
    const form = mountForm({
      initialValues: { a: ["x", "y", "z"] },
      initialErrors: { "a.2": "z error" },
      initialTouched: { "a.2": true },
    });

    form.insertListItem("a", "new", -1);
    form.reorderListItem("a", { from: 0, to: -1 });
    flush();

    expect(form.getValues()).toStrictEqual({ a: ["y", "new", "x", "z"] });
    expect(form.errors).toStrictEqual({ "a.3": "z error" });
    expect(form.isTouched("a.3")).toBe(true);
    expect(form.isTouched("a.2")).toBe(false);
  });
});

describe("replaceListItem", () => {
  test("replaces the item at an index and drops its errors and touched state, and no others", () => {
    const form = mountForm({
      initialValues: { a: [{ b: 1 }, { b: 2 }, { b: 3 }] },
      initialErrors: { "a.0.b": "error", "a.1.b": "kept" },
      initialTouched: { "a.0.b": true, "a.1.b": true },
    });

    form.replaceListItem("a", 0, { b: 100 });
    flush();

    expect(form.getValues()).toStrictEqual({ a: [{ b: 100 }, { b: 2 }, { b: 3 }] });
    expect(form.errors).toStrictEqual({ "a.1.b": "kept" });
    expect(form.isTouched("a.0.b")).toBe(false);
    expect(form.isTouched("a.1.b")).toBe(true);
  });
});
