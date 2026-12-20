import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
import { createForm, createFormActions, type FormActions } from "#/src/index.ts";
import { mountForm, unmount } from "#/tests/support/harness.ts";

type Values = { name: string; tags: string[] };

const initialValues: Values = { name: "Ada", tags: ["a", "b", "c"] };

function namedForm(name = "profile") {
  return mountForm<Values>({
    name,
    initialValues,
    validate: { name: (value) => (value === "" ? "Required" : null) },
  });
}

describe("createFormActions", () => {
  test("sets values, initial values and fields of the form with its name", () => {
    const form = namedForm();
    const actions = createFormActions<Values>("profile");

    actions.setFieldValue("name", "Grace");
    expect(form.getValues().name).toBe("Grace");
    actions.setFieldValue("name", (previous) => `${previous}!`);
    expect(form.getValues().name).toBe("Grace!");
    actions.setValues({ tags: ["x"] });
    expect(form.getValues()).toStrictEqual({ name: "Grace!", tags: ["x"] });
    actions.setInitialValues({ name: "Linus", tags: [] });
    expect(form.getInitialValues()).toStrictEqual({ name: "Linus", tags: [] });
  });

  test("sets and clears errors, and validates", () => {
    const form = namedForm();
    const actions = createFormActions<Values>("profile");

    actions.setErrors({ name: "one", tags: "two" });
    actions.setFieldError("tags.0", "three");
    actions.clearFieldError("tags");
    flush();
    expect({ ...form.errors }).toStrictEqual({ name: "one", "tags.0": "three" });
    actions.clearErrors();
    flush();
    expect({ ...form.errors }).toStrictEqual({});
    form.setFieldValue("name", "");
    actions.validateField("name");
    flush();
    expect({ ...form.errors }).toStrictEqual({ name: "Required" });
    form.clearErrors();
    actions.validate();
    flush();
    expect({ ...form.errors }).toStrictEqual({ name: "Required" });
  });

  test("changes lists", () => {
    const form = namedForm();
    const actions = createFormActions<Values>("profile");

    actions.insertListItem("tags", "d");
    actions.insertListItem("tags", "z", 0);
    actions.removeListItem("tags", 1);
    actions.reorderListItem("tags", { from: 0, to: 3 });
    expect(form.getValues().tags).toStrictEqual(["b", "c", "d", "z"]);
  });

  test("sets and resets touched and dirty state, and resets the form", () => {
    const form = namedForm();
    const actions = createFormActions<Values>("profile");

    actions.setTouched({ name: true });
    actions.setDirty({ tags: true });
    expect([form.isTouched("name"), form.isDirty("tags")]).toStrictEqual([true, true]);
    actions.resetTouched();
    actions.resetDirty();
    expect([form.isTouched("name"), form.isDirty("tags")]).toStrictEqual([false, false]);
    form.setFieldValue("name", "Grace");
    actions.resetDirty({ name: "Ada" });
    expect(form.getInitialValues().name).toBe("Ada");
    actions.reset();
    expect(form.getValues()).toStrictEqual(form.getInitialValues());
  });

  test("dispatches a CustomEvent named for the form and the action on window", () => {
    const heard = vi.fn();
    window.addEventListener("osechi-form:profile:set-field-value", heard);
    try {
      createFormActions<Values>("profile").setFieldValue("name", "Grace");
      expect(heard).toHaveBeenCalledTimes(1);
      expect(heard.mock.calls[0]?.[0]).toMatchObject({
        type: "osechi-form:profile:set-field-value",
        detail: { path: "name", value: "Grace" },
      });
    } finally {
      window.removeEventListener("osechi-form:profile:set-field-value", heard);
    }
  });

  const details: readonly [string, (actions: FormActions<Values>) => void, unknown][] = [
    [
      "set-field-value",
      (actions) => actions.setFieldValue("name", "Grace"),
      { path: "name", value: "Grace" },
    ],
    ["set-values", (actions) => actions.setValues({ name: "Grace" }), { name: "Grace" }],
    ["set-initial-values", (actions) => actions.setInitialValues(initialValues), initialValues],
    ["set-errors", (actions) => actions.setErrors({ name: "Taken" }), { name: "Taken" }],
    [
      "set-field-error",
      (actions) => actions.setFieldError("name", "Taken"),
      { path: "name", error: "Taken" },
    ],
    ["clear-field-error", (actions) => actions.clearFieldError("name"), "name"],
    ["clear-errors", (actions) => actions.clearErrors(), null],
    ["reset", (actions) => actions.reset(), null],
    ["validate", (actions) => actions.validate(), null],
    ["validate-field", (actions) => actions.validateField("name"), "name"],
    [
      "reorder-list-item",
      (actions) => actions.reorderListItem("tags", { from: 0, to: 1 }),
      { path: "tags", payload: { from: 0, to: 1 } },
    ],
    [
      "remove-list-item",
      (actions) => actions.removeListItem("tags", 1),
      { path: "tags", index: 1 },
    ],
    [
      "insert-list-item",
      (actions) => actions.insertListItem("tags", "d", 0),
      { path: "tags", item: "d", index: 0 },
    ],
    ["set-dirty", (actions) => actions.setDirty({ name: true }), { name: true }],
    ["set-touched", (actions) => actions.setTouched({ name: true }), { name: true }],
    ["reset-dirty", (actions) => actions.resetDirty({ name: "Ada" }), { name: "Ada" }],
    ["reset-touched", (actions) => actions.resetTouched(), null],
  ];

  test.each(details)(
    "the %s event carries the arguments of its command as its detail",
    (event, call, detail) => {
      const heard: unknown[] = [];
      const listener = (dispatched: Event) => {
        heard.push(Reflect.get(dispatched, "detail"));
      };
      window.addEventListener(`osechi-form:profile:${event}`, listener);
      try {
        call(createFormActions<Values>("profile"));
        expect(heard).toStrictEqual([detail]);
      } finally {
        window.removeEventListener(`osechi-form:profile:${event}`, listener);
      }
    },
  );

  test("reaches no form with another name, and no form with no name", () => {
    const other = namedForm("other");
    const unnamed = mountForm<Values>({ initialValues });
    createFormActions<Values>("profile").setFieldValue("name", "Grace");
    createFormActions<Values>("undefined").setFieldValue("name", "Grace");
    expect([other.getValues().name, unnamed.getValues().name]).toStrictEqual(["Ada", "Ada"]);
  });

  test("reaches every mounted form with the name", () => {
    const first = namedForm();
    const second = namedForm();
    createFormActions<Values>("profile").setFieldValue("name", "Grace");
    expect([first.getValues().name, second.getValues().name]).toStrictEqual(["Grace", "Grace"]);
  });

  test("reaches no form once its owner is disposed", () => {
    const form = namedForm();
    unmount();
    createFormActions<Values>("profile").setFieldValue("name", "Grace");
    expect(form.getValues().name).toBe("Ada");
  });

  test("a form created outside an owner listens for nothing", () => {
    const form = createForm<Values>({ name: "profile", initialValues });
    flush();
    createFormActions<Values>("profile").setFieldValue("name", "Grace");
    expect(form.getValues().name).toBe("Ada");
  });

  const invalidName = (name: string) =>
    `Form name "${name}" is invalid, it should contain only letters, numbers and dashes`;

  test.each(["with space", "dot.name", 'quote"'])(
    "throws for the name %j, in createFormActions and in createForm",
    (name) => {
      expect(() => createFormActions(name)).toThrow(invalidName(name));
      expect(() => createForm({ name })).toThrow(invalidName(name));
    },
  );

  test("throws for the empty name in createFormActions, but not in createForm", () => {
    expect(() => createFormActions("")).toThrow(invalidName(""));
    expect(() => createForm({ name: "" })).not.toThrow();
  });
});
