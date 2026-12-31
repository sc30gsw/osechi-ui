import { type Accessor, createEffect, createSignal, flush } from "solid-js";
import * as fc from "fast-check";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { createField, createForm, createFormField, type InputProps } from "#/src/index.ts";
import { mount, mountForm } from "#/tests/support/harness.ts";

function heardThrough(onChange: Accessor<unknown>) {
  const heard: unknown[] = [];
  const field = mount(() =>
    createFormField(onChange, { onExternalWrite: (value) => heard.push(value) }),
  );
  return { field, taken: () => heard.splice(0) };
}

const boundTo = (props: InputProps) => heardThrough(() => props.onChange);

describe("createFormField", () => {
  test("a write by the form is heard at once with the new value, and one by the input is not", () => {
    const form = mountForm({ initialValues: { amount: 1, note: "" } });
    const props = form.getInputProps("amount");
    const { field, taken } = boundTo(props);
    expect([field.bound(), field.path(), field.value()]).toEqual([true, "amount", 1]);

    props.onChange(2);
    flush();
    expect([field.value(), taken()], "typed").toEqual([2, []]);
    form.setFieldValue("amount", 3);
    expect(taken(), "before the flush").toEqual([3]);
    flush();
    expect(field.value()).toBe(3);
    form.setFieldValue("note", "x");
    expect(taken(), "another field").toEqual([]);
    form.setFieldValue("amount", 4, { forceUpdate: false });
    expect(taken(), "forceUpdate: false").toEqual([]);
    form.getField("amount").setValue(5);
    expect(taken(), "getField").toEqual([5]);
  });

  test("each command that writes values tells the field, also when its value stays the same", () => {
    const form = mountForm<{ amount?: number; note: string }>({
      initialValues: { amount: undefined, note: "" },
    });
    const { taken } = boundTo(form.getInputProps("amount"));
    form.reset();
    expect(taken(), "reset").toEqual([undefined]);
    form.resetField("amount");
    expect(taken(), "resetField").toEqual([undefined]);
    form.setFieldValue("amount", undefined);
    expect(taken(), "setFieldValue").toEqual([undefined]);
    form.setValues({ amount: 7 });
    expect(taken(), "setValues").toEqual([7]);
    form.setValues({ note: "x" });
    expect(taken(), "setValues of another field").toEqual([]);
    form.initialize({ amount: 8, note: "" });
    expect(taken(), "initialize").toEqual([8]);
    form.initialize({ amount: 9, note: "" });
    expect(taken(), "a second initialize").toEqual([]);
  });

  test("a field in a list hears the commands of its list, and a new path or a new handler", () => {
    const form = mountForm({ initialValues: { rows: [{ n: 1 }, { n: 2 }], other: 9 } });
    const [handler, setHandler] = createSignal<{ of: unknown }>({
      of: form.getInputProps("rows.0.n").onChange,
    });
    const { field, taken } = heardThrough(() => handler().of);
    const bindTo = (of: unknown) => {
      setHandler({ of });
      flush();
    };
    form.reorderListItem("rows", { from: 0, to: 1 });
    expect(taken(), "reorder").toEqual([2]);
    form.insertListItem("rows", { n: 3 });
    form.replaceListItem("rows", 0, { n: 4 });
    form.removeListItem("rows", 0);
    expect(taken(), "insert, replace, remove").toEqual([2, 4, 1]);

    bindTo(form.getInputProps("rows.0.n").onChange);
    expect(taken(), "a new handler of the same field").toEqual([]);
    bindTo(form.getInputProps("other").onChange);
    expect([field.path(), taken()], "another field").toEqual(["other", [9]]);
    form.setFieldValue("rows.0.n", 5);
    expect(taken(), "the field it left").toEqual([]);
    bindTo(() => {});
    expect([field.bound(), field.path(), field.value(), taken()], "no field").toEqual([
      false,
      null,
      undefined,
      [],
    ]);
    form.reset();
    expect(taken(), "not bound").toEqual([]);
    bindTo(form.getInputProps("other").onChange);
    expect(taken(), "bound again").toEqual([9]);
  });

  test("a write by an effect older than the input, and one by another input of the field", () => {
    const heard: unknown[] = [];
    const form = mount(() => {
      const made = createForm({ initialValues: { amount: 1 } });
      createEffect(
        () => true,
        () => made.setFieldValue("amount", 2),
      );
      const { onChange } = made.getInputProps("amount");
      createFormField(() => onChange, { onExternalWrite: (value) => heard.push(value) });
      return made;
    });
    expect(heard).toEqual([2]);
    form.getInputProps("amount").onChange(3);
    expect(heard).toEqual([2]);
  });

  test("a listener may read a prop, and an input that a listener bound to another field hears that one alone", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });
    const [decimals] = createSignal(1);
    const [path, setPath] = createSignal<"a" | "b">("a");
    const heard: string[] = [];
    mount(() => {
      createFormField(() => form.getInputProps("a").onChange, {
        onExternalWrite: () => {
          setPath("b");
          flush();
        },
      });
      createFormField<number>(() => form.getInputProps(path()).onChange, {
        onExternalWrite: (value) => heard.push(value.toFixed(decimals())),
      });
    });
    form.setFieldValue("a", 9);
    expect(heard).toEqual(["2.0"]);
  });

  test("a field of createField tells setValue and reset, and not what the input reports", () => {
    const made = mount(() => createField<number>({ initialValue: 1 }));
    const props = made.getInputProps();
    const { field, taken } = heardThrough(() => props.onChange);
    expect([field.bound(), field.path(), field.value()]).toEqual([true, "", 1]);
    props.onChange(2);
    expect(taken(), "typed").toEqual([]);
    made.setValue(2);
    expect(taken(), "the same value").toEqual([2]);
    made.reset();
    made.reset();
    expect(taken(), "reset").toEqual([1, 1]);
  });

  test("an input that is bound to the same path of another form follows that form", () => {
    const first = mountForm({ initialValues: { amount: 1 } });
    const second = mountForm({ initialValues: { amount: 2 } });
    const [form, setForm] = createSignal({ of: first });
    const { field, taken } = heardThrough(() => form().of.getInputProps("amount").onChange);

    setForm({ of: second });
    flush();
    expect([field.value(), taken()], "bound to the second").toEqual([2, [2]]);
    first.setFieldValue("amount", 3);
    expect(taken(), "a write by the first").toEqual([]);
    second.setFieldValue("amount", 4);
    expect(taken(), "a write by the second").toEqual([4]);
  });

  test("a new handler of the same field runs no effect that reads the field", () => {
    const form = mountForm({ initialValues: { amount: 1 } });
    const [withError, setWithError] = createSignal(true);
    const ran: unknown[] = [];
    mount(() => {
      const field = createFormField(
        () => form.getInputProps("amount", { withError: withError() }).onChange,
      );
      createEffect(field.path, (path) => void ran.push(path));
      createEffect(field.bound, (bound) => void ran.push(bound));
      createEffect(field.value, (value) => void ran.push(value));
    });
    expect(ran.splice(0)).toEqual(["amount", true, 1]);

    setWithError(false);
    flush();
    expect(ran).toEqual([]);
  });

  test("a form writes a field whose input asks for no news", () => {
    const form = mountForm({ initialValues: { amount: 1 } });
    const field = mount(() => createFormField(() => form.getInputProps("amount").onChange));

    form.setFieldValue("amount", 2);
    flush();
    expect(field.value()).toBe(2);
  });

  test("an input that left the page hears nothing", () => {
    const form = mountForm({ initialValues: { amount: 1 } });
    const { onChange } = form.getInputProps("amount");
    const heard: unknown[] = [];
    const [shown, setShown] = createSignal(true);
    mount(() => (
      <div>
        {shown()
          ? void createFormField(() => onChange, { onExternalWrite: (value) => heard.push(value) })
          : null}
      </div>
    ));
    form.setFieldValue("amount", 2);
    setShown(false);
    flush();
    form.setFieldValue("amount", 3);
    expect(heard).toEqual([2]);
  });

  test("for any writes and inputs, a field hears the ones that reach it and no other", async (context) => {
    const paths = ["a", "a.b", "a.b.c", "a.bc", "d"] as const;
    const reaches = (written: string, path: string) =>
      written === path || written.startsWith(`${path}.`) || path.startsWith(`${written}.`);
    await assertProperty(
      context,
      fc.property(
        fc.array(
          fc.record({ at: fc.constantFrom(...paths), typed: fc.boolean(), flushes: fc.boolean() }),
          { maxLength: 12 },
        ),
        (writes) => {
          const form = mountForm<Record<string, unknown>>({
            initialValues: { a: { b: { c: 0 }, bc: 0 }, d: 0 },
          });
          const inputs = paths.map((path) => ({
            path,
            ...boundTo(form.getInputProps(path as string)),
          }));
          for (const { at, typed, flushes } of writes) {
            const value = form.getField(at as string).getValue();
            if (typed) form.getInputProps(at as string).onChange(value);
            else form.setFieldValue(at as string, value);
            if (flushes) flush();
            for (const { path, taken } of inputs) {
              expect(taken().length, `${path} after a write at ${at}`).toBe(
                !typed && reaches(at, path) ? 1 : 0,
              );
            }
          }
        },
      ),
    );
  });

  test("the value has the type it is given", () => {
    const field = mount(() =>
      createFormField<number>(() => undefined, {
        onExternalWrite: (value) => {
          expectTypeOf(value).toEqualTypeOf<number>();
        },
      }),
    );
    expectTypeOf(field.value()).toEqualTypeOf<number | undefined>();
    expect(field.bound()).toBe(false);
  });
});
