import { createEffect, flush } from "solid-js";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";
import {
  createField,
  createForm,
  type CreateFieldReturn,
  type CreateFormReturn,
  type FormPath,
  formRootRule,
  hasLength,
  isNotEmpty,
  when,
} from "#/src/index.ts";
import { mount, mountForm, settleMicrotasks } from "#/tests/support/harness.ts";

type Values = { email: string; contact: { email: string; news: boolean }; terms: boolean };

const initialValues: Values = {
  email: "aya@example.com",
  contact: { email: "", news: false },
  terms: false,
};

describe("getField", () => {
  test("reads and writes the value of its path in the form, exact right after a write", () => {
    const form = mountForm({ initialValues });
    const field = form.getField("contact.email");

    expect(form.getField("email").getValue()).toBe("aya@example.com");
    field.setValue("ren@example.com");
    expect(field.getValue()).toBe("ren@example.com");
    expect(form.getValues().contact).toStrictEqual({ email: "ren@example.com", news: false });

    form.setFieldValue("contact.email", "mio@example.com");
    expect(field.getValue()).toBe("mio@example.com");
  });

  test("reruns a reader of its value after the flush", () => {
    const heard: string[] = [];
    const form = mount(() => {
      const created = createForm({ initialValues });
      const field = created.getField("email");
      createEffect(
        () => field.getValue(),
        (value) => {
          heard.push(value);
        },
      );
      return created;
    });

    form.setFieldValue("email", "ren@example.com");
    flush();

    expect(heard).toEqual(["aya@example.com", "ren@example.com"]);
  });

  test("gives the input props the form gives, of the type it was asked for", () => {
    const form = mountForm({
      name: "sign-up",
      initialValues,
      initialErrors: { terms: "Tick the box" },
      enhanceGetInputProps: ({ field }) => ({ title: field }),
    });
    const terms = form.getField("terms", { type: "checkbox" });
    const props = terms.getInputProps();

    expect(props).toMatchObject({
      checked: false,
      error: "Tick the box",
      "data-path": "sign-up-terms",
      title: "terms",
    });
    props.onChange(true);
    flush();
    expect(props.checked).toBe(true);
    expect(form.values.terms).toBe(true);

    expect(form.getField("terms").getInputProps()).toHaveProperty("value", true);
    const other = form.getField("terms").getInputProps({ type: "checkbox", withError: false });
    expect(other).toHaveProperty("checked", true);
    expect(other).not.toHaveProperty("error");
  });

  test("shares the error of its path with the form", () => {
    const form = mountForm({ initialValues });
    const field = form.getField("email");

    expect(field.error).toBeNull();
    field.setError("Taken");
    flush();
    expect(field.error).toBe("Taken");
    expect({ ...form.errors }).toStrictEqual({ email: "Taken" });

    form.clearFieldError("email");
    flush();
    expect(field.error).toBeNull();
  });

  test("validates with the rule of the form and gives the error", async () => {
    const form = mountForm({
      initialValues,
      validate: {
        email: isNotEmpty("Required"),
        contact: { email: when((values) => values.contact.news, isNotEmpty("Required")) },
      },
    });
    const field = form.getField("contact.email");

    await expect(field.validate()).resolves.toBeNull();
    form.setFieldValue("contact.news", true);
    await expect(field.validate()).resolves.toBe("Required");
    flush();
    expect(field.error).toBe("Required");
    expect({ ...form.errors }).toStrictEqual({ "contact.email": "Required" });
  });

  test("is validating while the rule of its own path runs", async () => {
    const answer = Promise.withResolvers<string | null>();
    const form = mountForm({ initialValues, validate: { email: () => answer.promise } });

    const result = form.getField("email").validate();
    flush();
    expect(form.getField("email").isValidating).toBe(true);
    expect(form.getField("contact.email").isValidating).toBe(false);

    answer.resolve("Taken");
    await expect(result).resolves.toBe("Taken");
    flush();
    expect(form.getField("email").isValidating).toBe(false);
  });

  test("resetTouched forgets the visits of its path and of what is inside it", () => {
    const form = mountForm({ initialValues });
    form.getField("contact.email").getInputProps().onFocus?.();
    form.getField("email").getInputProps().onFocus?.();
    const contact = form.getField("contact");

    expect(contact.isTouched()).toBe(true);
    contact.resetTouched();

    expect(contact.isTouched()).toBe(false);
    expect(form.getTouched()).toStrictEqual({ email: true });
  });

  test("reset puts back the value, the error, and the touched and dirty state of its path alone", () => {
    const form = mountForm({ initialValues });
    const field = form.getField("email");
    field.setValue("ren@example.com");
    form.setFieldValue("contact.email", "mio@example.com");
    form.setErrors({ email: "Taken", "contact.email": "Taken" });
    expect([field.isTouched(), field.isDirty()]).toEqual([true, true]);

    field.reset();
    flush();

    expect([field.isTouched(), field.isDirty()]).toEqual([false, false]);
    expect(form.getValues()).toStrictEqual({
      ...initialValues,
      contact: { email: "mio@example.com", news: false },
    });
    expect({ ...form.errors }).toStrictEqual({ "contact.email": "Taken" });
    expect(form.isDirty("contact.email")).toBe(true);
  });

  test("tells a watcher of a reset that the field is no longer touched", () => {
    const form = mountForm({ initialValues });
    const heard = vi.fn();
    mount(() => {
      form.watch("email", ({ touched }) => {
        heard(touched);
      });
    });
    const field = form.getField("email");
    field.setValue("changed");
    field.reset();
    flush();

    expect(heard.mock.calls).toEqual([[true], [false]]);
  });

  test("fits a component that takes a createField", () => {
    const shown = (field: CreateFieldReturn<string>) => field.getInputProps().value;
    const form = mountForm({ initialValues });
    const alone = mount(() => createField({ initialValue: "alone" }));

    expect([shown(form.getField("email")), shown(alone)]).toEqual(["aya@example.com", "alone"]);
  });

  test("takes the paths of the values, and FormPath those that hold a type", () => {
    type Form = CreateFormReturn<Values>;

    expectTypeOf<FormPath<Values, string>>().toEqualTypeOf<"email" | "contact.email">();
    expectTypeOf<FormPath<Values, boolean>>().toEqualTypeOf<"terms" | "contact.news">();
    expectTypeOf<Form["getField"]>().toBeCallableWith("contact.email");
    expectTypeOf<Parameters<Form["getField"]>[0]>().toEqualTypeOf<FormPath<Values>>();
    const checkbox = (form: Form) => form.getField("terms", { type: "checkbox" });
    expectTypeOf<ReturnType<typeof checkbox>>().toEqualTypeOf<
      CreateFieldReturn<boolean, "checkbox">
    >();
  });
});

describe("resetField", () => {
  test("clears the errors of its field and of what is inside it, and keeps the others", () => {
    const form = mountForm({
      initialValues,
      initialErrors: { contact: "Incomplete", "contact.email": "Required", email: "Taken" },
      clearInputErrorOnChange: false,
    });

    form.resetField("contact");
    flush();

    expect({ ...form.errors }).toStrictEqual({ email: "Taken" });
  });

  test("drops the validations in flight of its field, of what is inside it and of what holds it", async () => {
    const answers: ((error: string) => void)[] = [];
    const asks = (_value: unknown, _values: unknown) =>
      new Promise<string>((resolve) => {
        answers.push(resolve);
      });
    const deep = { email: "", team: { contact: { email: "" } } };
    const form = mountForm({
      initialValues: deep,
      validate: {
        email: asks,
        team: { [formRootRule]: asks, contact: { [formRootRule]: asks, email: asks } },
      },
    });
    const related = ["team", "team.contact", "team.contact.email"];
    const dropped = related.map((path) => form.validateField(path));
    const kept = form.validateField("email");

    form.resetField("team.contact");
    flush();
    expect(related.map((path) => form.isValidating(path))).toEqual([false, false, false]);
    expect(form.isValidating("email")).toBe(true);

    for (const answer of answers) answer("Refused");
    for (const result of dropped) {
      await expect(result).resolves.toMatchObject({ superseded: true });
    }
    await kept;
    await settleMicrotasks();
    flush();
    expect({ ...form.errors }).toStrictEqual({ email: "Refused" });
  });

  test("leaves the errors a validation of the whole form finds beside and above its field", async () => {
    let answer: (error: null) => void = () => undefined;
    const form = mountForm({
      initialValues: { mail: "a", name: "", jobs: [{ title: "" }] },
      validate: {
        mail: () =>
          new Promise<null>((resolve) => {
            answer = resolve;
          }),
        name: isNotEmpty("Required"),
        jobs: { [formRootRule]: hasLength({ min: 2 }, "Two jobs"), title: isNotEmpty("Required") },
      },
    });
    const validation = form.validate();

    form.resetField("jobs.0.title");
    form.resetField("name");
    await form.validateField("name");
    answer(null);
    await validation;
    flush();

    expect({ ...form.errors }).toStrictEqual({ jobs: "Two jobs", name: "Required" });
  });

  test("keeps the errors of an inserted row when a field inside it is reset", async () => {
    let answer: (error: null) => void = () => undefined;
    const form = mountForm({
      initialValues: { mail: "a", jobs: [{ title: "", place: "" }] },
      validate: {
        mail: () =>
          new Promise<null>((resolve) => {
            answer = resolve;
          }),
      },
    });
    const validation = form.validate();
    form.insertListItem("jobs", { title: "", place: "" });
    form.setFieldError("jobs.1.title", "Required");

    form.resetField("jobs.1.place");
    answer(null);
    await validation;
    flush();

    expect({ ...form.errors }).toStrictEqual({ "jobs.1.title": "Required" });
  });

  test("drops a validation that waits for the debounce", () => {
    vi.useFakeTimers();
    try {
      const rule = vi.fn(() => "Refused");
      const form = mountForm({
        initialValues,
        validate: { email: rule },
        validateInputOnChange: ["email"],
        validateDebounce: 100,
      });
      form.setFieldValue("email", "");

      form.resetField("email");
      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(200);
      flush();

      expect(rule).not.toHaveBeenCalled();
      expect({ ...form.errors }).toStrictEqual({});
    } finally {
      vi.useRealTimers();
    }
  });
});
