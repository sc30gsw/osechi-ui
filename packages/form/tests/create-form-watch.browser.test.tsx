import { createEffect, createRoot, createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";
import type { InputProps } from "#/src/index.ts";
import { disposeOnUnmount, mount, mountForm } from "#/tests/support/harness.ts";

function typeInto(element: HTMLInputElement, text: string): void {
  element.value = text;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

function inputBoundTo(props: InputProps) {
  const element = document.createElement("input");
  element.value = String(props.value);
  element.addEventListener("input", props.onInput);
  return element;
}

function changes<Value>(read: () => Value): Value[] {
  return mount(() => {
    const seen: Value[] = [];
    createEffect(read, (value) => {
      seen.push(value);
    });
    return seen;
  });
}

describe("watch", () => {
  test("calls the subscriber when its field changes through an input, with touched and dirty", () => {
    const spy = vi.fn();
    const form = mountForm({ initialValues: { name: "test", area: "area" } });
    mount(() => form.watch("name", spy));
    const name = inputBoundTo(form.getInputProps("name"));
    const area = inputBoundTo(form.getInputProps("area"));

    typeInto(area, "area1");
    expect(spy).not.toHaveBeenCalled();
    typeInto(name, "test1");
    expect(spy).toHaveBeenLastCalledWith({
      previousValue: "test",
      value: "test1",
      touched: true,
      dirty: true,
    });
    typeInto(name, "test");
    expect(spy).toHaveBeenLastCalledWith({
      previousValue: "test1",
      value: "test",
      touched: true,
      dirty: false,
    });
  });

  test("initialize calls the subscriber only when its field changes", () => {
    const changed = mountForm({ initialValues: { a: "", b: "" } });
    const unchanged = mountForm({ initialValues: { a: "", b: "" } });
    const changedSpy = vi.fn();
    const unchangedSpy = vi.fn();
    mount(() => {
      changed.watch("a", changedSpy);
      unchanged.watch("a", unchangedSpy);
    });

    changed.initialize({ a: "c", b: "" });
    unchanged.initialize({ a: "", b: "d" });

    expect(changedSpy).toHaveBeenCalledWith({
      previousValue: "",
      value: "c",
      touched: false,
      dirty: false,
    });
    expect(unchangedSpy).not.toHaveBeenCalled();
  });

  test("a watcher of a list hears setFieldValue inside it and every list operation", () => {
    const form = mountForm({
      initialValues: {
        products: [
          { name: "phone", quantity: 1 },
          { name: "laptop", quantity: 2 },
        ],
      },
    });
    const spy = vi.fn();
    mount(() => form.watch("products", spy));

    form.setFieldValue("products.0.quantity", 5);
    expect(spy).toHaveBeenLastCalledWith({
      previousValue: [
        { name: "phone", quantity: 1 },
        { name: "laptop", quantity: 2 },
      ],
      value: [
        { name: "phone", quantity: 5 },
        { name: "laptop", quantity: 2 },
      ],
      touched: true,
      dirty: true,
    });
    form.insertListItem("products", { name: "tablet", quantity: 3 });
    expect(spy.mock.lastCall?.[0].value).toHaveLength(3);
    form.removeListItem("products", 1);
    expect(spy.mock.lastCall?.[0].value.map(({ name }: { name: string }) => name)).toStrictEqual([
      "phone",
      "tablet",
    ]);
    form.reorderListItem("products", { from: 0, to: 1 });
    expect(spy.mock.lastCall?.[0].value[0].name).toBe("tablet");
    form.replaceListItem("products", 0, { name: "watch", quantity: 1 });
    expect(spy.mock.lastCall?.[0].value[0].name).toBe("watch");
    expect(spy).toHaveBeenCalledTimes(5);
  });

  test("a parent watcher is called once when a parent and a child are both watched", () => {
    const form = mountForm({ initialValues: { products: [{ name: "phone", quantity: 1 }] } });
    const parent = vi.fn();
    const child = vi.fn();
    mount(() => {
      form.watch("products", parent);
      form.watch("products.0.quantity", child);
    });

    form.insertListItem("products", { name: "tablet", quantity: 2 });
    expect(parent).toHaveBeenCalledTimes(1);
    expect(child).not.toHaveBeenCalled();
    parent.mockClear();
    form.setFieldValue("products.0.quantity", 5);
    expect(parent).toHaveBeenCalledTimes(1);
    expect(child).toHaveBeenCalledTimes(1);
  });

  test("with cascadeUpdates, a child watcher hears a write to its parent", () => {
    const form = mountForm({ cascadeUpdates: true, initialValues: { person: { name: "" } } });
    const person = vi.fn();
    const name = vi.fn();
    mount(() => form.watch("person", person));

    form.setFieldValue("person.name", "jane doe");
    expect(person).toHaveBeenCalledWith({
      previousValue: { name: "" },
      value: { name: "jane doe" },
      touched: true,
      dirty: true,
    });
    mount(() => form.watch("person.name", name));
    form.setFieldValue("person", { name: "john doe" });
    expect(name).toHaveBeenCalledWith({
      previousValue: "jane doe",
      value: "john doe",
      touched: true,
      dirty: true,
    });
  });

  test("without cascadeUpdates, a child watcher does not hear a write to its parent", () => {
    const form = mountForm({ initialValues: { person: { name: "" } } });
    const name = vi.fn();
    mount(() => form.watch("person.name", name));

    form.setFieldValue("person", { name: "john doe" });

    expect(name).not.toHaveBeenCalled();
  });

  test("a child watcher hears setValues, initialize and list operations that change it", () => {
    const values = mountForm({ cascadeUpdates: true, initialValues: { person: { name: "" } } });
    const initialized = mountForm({
      cascadeUpdates: true,
      initialValues: { person: { name: "" } },
    });
    const list = mountForm({
      cascadeUpdates: true,
      initialValues: { products: [{ name: "phone" }] },
    });
    const spies = [vi.fn(), vi.fn(), vi.fn()];
    mount(() => {
      values.watch("person.name", spies[0]);
      initialized.watch("person.name", spies[1]);
      list.watch("products.0.name", spies[2]);
    });

    values.setValues({ person: { name: "jane doe" } });
    initialized.initialize({ person: { name: "jane doe" } });
    list.replaceListItem("products", 0, { name: "tablet" });

    expect(spies.map((spy) => spy.mock.lastCall?.[0])).toMatchObject([
      { previousValue: "", value: "jane doe" },
      { previousValue: "", value: "jane doe" },
      { previousValue: "phone", value: "tablet" },
    ]);
  });

  test("reset and resetField call the subscriber only when its field changes", () => {
    const form = mountForm({ initialValues: { a: "initial", b: "" } });
    const spy = vi.fn();
    mount(() => form.watch("a", spy));

    form.setFieldValue("b", "changed");
    spy.mockClear();
    form.reset();
    expect(spy).not.toHaveBeenCalled();
    form.resetField("b");
    expect(spy).not.toHaveBeenCalled();

    form.setFieldValue("a", "changed");
    spy.mockClear();
    form.reset();
    expect(spy).toHaveBeenCalledWith({
      previousValue: "changed",
      value: "initial",
      touched: false,
      dirty: false,
    });
    form.setFieldValue("a", "changed");
    form.resetField("a");
    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({ previousValue: "changed", value: "initial" }),
    );
  });

  test("a subscriber stops when its owner is disposed", () => {
    const form = mountForm({ initialValues: { a: 1 } });
    const spy = vi.fn();
    const stop = createRoot((dispose) => {
      form.watch("a", spy);
      return dispose;
    });

    form.setFieldValue("a", 2);
    stop();
    form.setFieldValue("a", 3);

    expect(spy).toHaveBeenCalledTimes(1);
  });
});

test("a watcher whose owner is disposed leaves the others of its path, and one with no owner stays", () => {
  const form = mountForm({ initialValues: { a: 1 } });
  const heard: string[] = [];
  const disposeFirst = createRoot((dispose) => {
    form.watch("a", () => {
      heard.push("first");
    });
    return dispose;
  });
  mount(() => {
    form.watch("a", () => {
      heard.push("second");
    });
  });
  form.watch("a", () => {
    heard.push("ownerless");
  });

  disposeFirst();
  form.setFieldValue("a", 2);

  expect(heard).toStrictEqual(["second", "ownerless"]);
});

describe("watchValue", () => {
  test("gives the value at a path and follows each command that changes it", () => {
    const form = mountForm<{ name: string; area?: string }>({
      initialValues: { name: "test", area: "area" },
    });
    const name = changes(form.watchValue("name"));

    form.setFieldValue("name", "updated");
    flush();
    form.setValues({ name: "values" });
    flush();
    form.reset();
    flush();
    form.setFieldValue("name", "field");
    flush();
    form.resetField("name");
    flush();

    expect(name).toStrictEqual(["test", "updated", "values", "test", "field", "test"]);
  });

  test("follows initialize from no value", () => {
    const form = mountForm<{ name?: string }>();
    const name = form.watchValue("name");

    expect(name()).toBeUndefined();
    form.initialize({ name: "initialized" });
    flush();
    expect(name()).toBe("initialized");
  });

  test("does not run its reader again when another field changes", () => {
    const form = mountForm({ initialValues: { name: "test", area: "area" } });
    const name = changes(form.watchValue("name"));

    form.setFieldValue("area", "updated");
    flush();
    expect(name).toStrictEqual(["test"]);
    form.setFieldValue("name", "updated");
    flush();
    expect(name).toStrictEqual(["test", "updated"]);
  });

  test("follows a list through its operations, a parent through its child, and a child through its parent", () => {
    const form = mountForm({
      initialValues: { products: [{ name: "phone" }], person: { name: "john" } },
    });
    const products = form.watchValue("products");
    const person = form.watchValue("person");
    const name = form.watchValue("person.name");

    form.insertListItem("products", { name: "tablet" });
    flush();
    expect(products()).toStrictEqual([{ name: "phone" }, { name: "tablet" }]);
    form.removeListItem("products", 0);
    form.setFieldValue("person.name", "jane");
    flush();
    expect(products()).toStrictEqual([{ name: "tablet" }]);
    expect(person()).toStrictEqual({ name: "jane" });
    form.setFieldValue("person", { name: "jim" });
    flush();
    expect(name()).toBe("jim");
  });

  test("a reader that changes the path it watches follows the new path only", () => {
    const form = mountForm({ initialValues: { name: "test", area: "area" } });
    const [path, setPath] = createSignal<"name" | "area">("name");
    const seen = changes(() => form.watchValue(path())());

    setPath("area");
    flush();
    form.setFieldValue("area", "updated");
    flush();
    form.setFieldValue("name", "ignored");
    flush();

    expect(seen).toStrictEqual(["test", "area", "updated"]);
  });

  test("infers its type from the path", () => {
    const form = mountForm({
      initialValues: {
        name: "test",
        age: 21,
        person: { country: "Poland" },
        products: [{ price: 100 }],
      },
    });

    expectTypeOf(form.watchValue("name")).returns.toEqualTypeOf<string>();
    expectTypeOf(form.watchValue("age")).returns.toEqualTypeOf<number>();
    expectTypeOf(form.watchValue("person.country")).returns.toEqualTypeOf<string>();
    expectTypeOf(form.watchValue("person")).returns.toEqualTypeOf<{ country: string }>();
    expectTypeOf(form.watchValue("products.0.price")).returns.toEqualTypeOf<number>();
    expect(form.watchValue("products.0.price")()).toBe(100);
  });

  test("a component that reads it updates when an input bound to the form changes", () => {
    const host = document.createElement("div");
    document.body.append(host);
    disposeOnUnmount(() => host.remove());
    const form = mountForm({ initialValues: { name: "" } });
    disposeOnUnmount(
      render(() => {
        const name = form.watchValue("name");
        return (
          <>
            <input {...form.getInputProps("name")} aria-label="name" />
            <div data-testid="watched">{name()}</div>
          </>
        );
      }, host),
    );
    const input = host.querySelector("input");
    if (input === null) throw new Error("the input was not rendered");

    typeInto(input, "test");
    flush();

    expect(host.querySelector("[data-testid=watched]")?.textContent).toBe("test");
  });
});
