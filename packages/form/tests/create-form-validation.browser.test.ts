import { flush } from "solid-js";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";
import {
  formRootRule,
  hasLength,
  isEmail,
  isInRange,
  isJSONString,
  isNotEmpty,
  isNotEmptyHTML,
  isOneOf,
  isUrl,
  matches,
  matchesField,
  schemaResolver,
  type StandardSchema,
} from "#/src/index.ts";
import { mountForm } from "#/tests/support/harness.ts";

const fruits = {
  banana: (value: string) => (value !== "test-banana" ? "invalid banana" : null),
  orange: (value: string) => (value !== "test-orange" ? "invalid orange" : null),
};

describe("validate", () => {
  test.each([
    ["a rules record", fruits],
    [
      "a function",
      (values: { banana: string; orange: string }) => ({
        banana: fruits.banana(values.banana),
        orange: fruits.orange(values.orange),
      }),
    ],
  ])("validates every field with %s and writes the errors", (_kind, validate) => {
    const form = mountForm({ initialValues: { banana: "", orange: "", bar: 42 }, validate });

    expect(form.validate()).toStrictEqual({
      hasErrors: true,
      errors: { banana: "invalid banana", orange: "invalid orange" },
    });
    flush();
    expect(form.errors).toStrictEqual({ banana: "invalid banana", orange: "invalid orange" });
    form.setFieldValue("banana", "test-banana");
    expect(form.validate()).toStrictEqual({
      hasErrors: true,
      errors: { orange: "invalid orange" },
    });
    form.setFieldValue("orange", "test-orange");
    expect(form.validate()).toStrictEqual({ hasErrors: false, errors: {} });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("a rule gets the path of the value it validates", () => {
    const form = mountForm({
      initialValues: { a: [{ b: 1 }, { b: 2 }] },
      validate: { a: { b: (_value, _values, path) => (path === "a.0.b" ? "error" : null) } },
    });

    expect(form.validate()).toStrictEqual({ hasErrors: true, errors: { "a.0.b": "error" } });
  });

  test("validates nested objects and lists, readonly ones included", () => {
    type Values = {
      readonly a: { readonly b: { readonly c: number } };
      readonly list: readonly { readonly b: number }[];
      readonly people: readonly { readonly name: string; readonly age: number }[];
    };
    const form = mountForm<Values>({
      clearInputErrorOnChange: false,
      initialValues: {
        a: { b: { c: 1 } },
        list: [{ b: 1 }, { b: 1 }, { b: 3 }],
        people: [{ name: "Foo", age: 100 }],
      },
      validate: {
        a: { b: { c: (value) => (value === 1 ? "error-c" : null) } },
        list: { b: (value) => (value < 2 ? "error-b" : null) },
        people: {
          name: (value) => (value.startsWith("B") ? null : "error-name"),
          age: (value) => (value < 100 ? null : "error-age"),
        },
      },
    });

    expect(form.validate()).toStrictEqual({
      hasErrors: true,
      errors: {
        "a.b.c": "error-c",
        "list.0.b": "error-b",
        "list.1.b": "error-b",
        "people.0.name": "error-name",
        "people.0.age": "error-age",
      },
    });
    form.setFieldValue("a.b.c", 2);
    form.setFieldValue("list.0.b", 4);
    form.setFieldValue("list.1.b", 5);
    flush();
    expect(Object.keys(form.errors)).toHaveLength(5);
    form.setFieldValue("people.0.name", "Bar");
    form.setFieldValue("people.0.age", 1);
    expect(form.validate()).toStrictEqual({ hasErrors: false, errors: {} });
  });

  test("gives a list nested in a list item to its root rule, once per list", () => {
    const rootRule = vi.fn((options: { text: string }[], _values: unknown, path: string) =>
      options.length < 2 ? `${path} needs 2 options` : null,
    );
    const form = mountForm({
      initialValues: {
        questions: [
          { title: "a", options: [{ text: "one" }] },
          { title: "b", options: [{ text: "one" }, { text: "" }] },
        ],
      },
      validate: {
        questions: {
          [formRootRule]: (questions) => (questions.length === 0 ? "required" : null),
          title: (value) => (value === "" ? "required" : null),
          options: {
            [formRootRule]: rootRule,
            text: (value) => (value === "" ? "required" : null),
          },
        },
      },
    });

    form.validate();
    flush();

    expect(rootRule).toHaveBeenCalledWith(
      [{ text: "one" }],
      expect.anything(),
      "questions.0.options",
      expect.anything(),
    );
    expect(rootRule).toHaveBeenCalledTimes(2);
    expect(form.errors).toStrictEqual({
      "questions.0.options": "questions.0.options needs 2 options",
      "questions.1.options.1.text": "required",
    });
  });

  test("clears an error that no longer holds once another field's value settled it", () => {
    const form = mountForm({
      initialValues: { password: "", again: "secret" },
      validate: {
        again: (value: string, values: { password: string }) =>
          value === values.password ? null : "not the same",
      },
    });

    form.validate();
    flush();
    expect(form.errors).toStrictEqual({ again: "not the same" });
    form.setFieldValue("password", "secret");
    expect(form.validate()).toStrictEqual({ hasErrors: false, errors: {} });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("a rule that throws gives its message, or what resolveValidationError makes of it", () => {
    const thrower = () => {
      throw new Error("broken");
    };
    const plain = mountForm({ initialValues: { a: 1 }, validate: { a: thrower } });
    const resolved = mountForm({
      initialValues: { a: 1 },
      validate: { a: thrower },
      resolveValidationError: () => "resolved",
    });

    expect(plain.validate().errors).toStrictEqual({ a: "broken" });
    expect(resolved.validate().errors).toStrictEqual({ a: "resolved" });
  });

  test("a synchronous Standard Schema sets the errors", () => {
    const schema: StandardSchema = {
      "~standard": {
        validate: (value) =>
          Reflect.get(Object(value), "name") === ""
            ? { issues: [{ message: "Required", path: ["name"] }] }
            : {},
      },
    };
    const form = mountForm({
      initialValues: { name: "" },
      validate: schemaResolver(schema, { sync: true }) as (
        values: unknown,
      ) => Record<string, string>,
    });

    expect(form.validate()).toStrictEqual({ hasErrors: true, errors: { name: "Required" } });
    expect(form.isValid()).toBe(false);
    expect(form.validateField("name")).toStrictEqual({ hasError: true, error: "Required" });
    form.setFieldValue("name", "Ada");
    expect(form.isValid()).toBe(true);
  });
});

describe("validateField", () => {
  test("validates one field and writes only its error", () => {
    const form = mountForm({ initialValues: { banana: "", orange: "" }, validate: fruits });

    expect(form.validateField("banana")).toStrictEqual({ hasError: true, error: "invalid banana" });
    flush();
    expect(form.errors).toStrictEqual({ banana: "invalid banana" });
    form.setFieldValue("banana", "test-banana");
    expect(form.validateField("banana")).toStrictEqual({ hasError: false, error: null });
    flush();
    expect(form.errors).toStrictEqual({});
  });
});

describe("isValid", () => {
  test("says whether the form or a field is valid and writes no error", () => {
    const form = mountForm({
      initialValues: { a: 1, b: 2 },
      validate: { a: (value: number) => (value < 2 ? "error" : null) },
    });

    expect([form.isValid(), form.isValid("a"), form.isValid("b")]).toStrictEqual([
      false,
      false,
      true,
    ]);
    flush();
    expect(form.errors).toStrictEqual({});
    form.setFieldValue("a", 2);
    expect([form.isValid(), form.isValid("a"), form.isValid("b")]).toStrictEqual([
      true,
      true,
      true,
    ]);
  });

  test("is a plain boolean with the built-in validators", () => {
    const form = mountForm({
      initialValues: {
        email: "",
        name: "",
        url: "",
        range: 0,
        json: "",
        html: "",
        oneOf: "",
        pattern: "",
        password: "",
        passwordConfirm: "",
      },
      validate: {
        email: isEmail("Invalid email"),
        name: isNotEmpty("Required"),
        url: isUrl("Invalid URL"),
        range: isInRange({ min: 1, max: 10 }, "Out of range"),
        json: isJSONString("Invalid JSON"),
        html: isNotEmptyHTML("Required"),
        oneOf: isOneOf(["a", "b"], "Invalid"),
        pattern: matches(/^[a-z]+$/, "Invalid"),
        password: hasLength({ min: 8 }, "Too short"),
        passwordConfirm: matchesField("password", "Does not match"),
      },
    });

    expectTypeOf(form.isValid()).toEqualTypeOf<boolean>();
    expect(form.isValid()).toBe(false);
  });
});

test("initialize clears every error, and none with clearInputErrorOnChange set to false", () => {
  const initialErrors = { name: "Taken", city: "Unknown" };
  const initialValues = { name: "", city: "" };
  const clears = mountForm({ initialValues, initialErrors });
  const keeps = mountForm({ initialValues, initialErrors, clearInputErrorOnChange: false });

  for (const form of [clears, keeps]) form.initialize({ name: "Aya", city: "" });
  flush();

  expect({ ...clears.errors }).toStrictEqual({});
  expect({ ...keeps.errors }).toStrictEqual(initialErrors);
});
