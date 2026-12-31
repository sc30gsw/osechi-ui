import { createEffect, createRoot, flush } from "solid-js";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";
import {
  createForm,
  type FormFieldValidationResult,
  type FormValidationResult,
  isNotEmpty,
  schemaResolver,
  type StandardSchema,
} from "#/src/index.ts";
import { mountForm, settleMicrotasks } from "#/tests/support/harness.ts";

type Pending = { value: string; signal: AbortSignal; resolve: (error: string | null) => void };

function pendingRule() {
  const calls: Pending[] = [];
  const rule = (value: string, _values: unknown, _path: string, signal: AbortSignal) =>
    new Promise<string | null>((resolve) => {
      calls.push({ value, signal, resolve });
    });
  return { calls, rule };
}

function call(calls: readonly Pending[], index: number): Pending {
  const found = calls[index];
  if (found === undefined) throw new Error(`no call ${index} of the rule was made`);
  return found;
}

const required = async (value: string) => (value === "" ? "required" : null);

describe("asynchronous rules", () => {
  test("validate, validateField and isValid return promises that settle to the results", async () => {
    const form = mountForm({ initialValues: { a: "", b: "valid" }, validate: { a: required } });

    const validation = form.validate();
    const field = form.validateField("a");
    const valid = form.isValid();
    const validField = form.isValid("b");

    expect(validation).toBeInstanceOf(Promise);
    expect(field).toBeInstanceOf(Promise);
    expect(valid).toBeInstanceOf(Promise);
    expect(await validation).toStrictEqual({ hasErrors: true, errors: { a: "required" } });
    expect(await field).toStrictEqual({ hasError: true, error: "required" });
    expect(await valid).toBe(false);
    expect(await validField).toBe(true);
    flush();
    expect(form.errors).toStrictEqual({ a: "required" });
  });

  test("an asynchronous validate function returns a promise and writes its errors", async () => {
    const form = mountForm({
      initialValues: { a: "" },
      validate: async (values: { a: string }) => ({ a: values.a === "" ? "required" : null }),
    });

    const validation = form.validate();

    expect(validation).toBeInstanceOf(Promise);
    expect(await validation).toStrictEqual({ hasErrors: true, errors: { a: "required" } });
    expect(form.getValues()).toStrictEqual({ a: "" });
  });

  test("an asynchronous Standard Schema sets the errors and validates a single field", async () => {
    const schema: StandardSchema = {
      "~standard": {
        validate: async (value) => {
          const { name } = value as { name: string };
          return name.length < 2
            ? { issues: [{ message: "Name too short", path: ["name"] }] }
            : { issues: [] };
        },
      },
    };
    const form = mountForm({ initialValues: { name: "" }, validate: schemaResolver(schema) });

    expect(await form.validate()).toStrictEqual({
      hasErrors: true,
      errors: { name: "Name too short" },
    });
    expect(await form.isValid()).toBe(false);
    form.setFieldValue("name", "Ada");
    expect(await form.validateField("name")).toStrictEqual({ hasError: false, error: null });
  });

  test("the types say a promise may come back when a rule returns one, and a plain result when none does", () => {
    const form = mountForm({ initialValues: { name: "" }, validate: { name: required } });
    const sync = mountForm({ initialValues: { name: "" }, validate: { name: isNotEmpty() } });

    expectTypeOf(form.validate()).toEqualTypeOf<
      FormValidationResult | Promise<FormValidationResult>
    >();
    expectTypeOf(form.validateField("name")).toEqualTypeOf<
      FormFieldValidationResult | Promise<FormFieldValidationResult>
    >();
    expectTypeOf(form.isValid()).toEqualTypeOf<boolean | Promise<boolean>>();
    expectTypeOf(sync.validate()).toEqualTypeOf<FormValidationResult>();
    expectTypeOf(sync.isValid()).toEqualTypeOf<boolean>();
    expect(sync.isValid()).toBe(false);
  });
});

describe("validating", () => {
  test("isValidating does not stay true for a reader when a synchronous rule flushes", () => {
    const form = mountForm({
      initialValues: { a: "1" },
      validateInputOnChange: true,
      validate: {
        a: () => {
          flush();
          return null;
        },
      },
    });
    const seen: boolean[] = [];
    const dispose = createRoot((disposer) => {
      createEffect(
        () => form.isValidating("a"),
        (validating) => {
          seen.push(validating);
        },
      );
      return disposer;
    });
    flush();

    form.setFieldValue("a", "2");
    flush();

    expect(seen.at(-1)).toBe(false);
    dispose();
  });

  test("is not set by a synchronous validation", () => {
    const form = mountForm({ initialValues: { a: "" }, validate: { a: isNotEmpty("required") } });

    form.validate();
    form.validateField("a");

    expect(form.isValidating()).toBe(false);
    flush();
    expect(form.validating).toBe(false);
  });

  test("is set while an asynchronous validation is unsettled, for the form and for its path", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "", b: "" }, validate: { a: rule } });

    const validation = form.validateField("a");

    expect([form.isValidating(), form.isValidating("a"), form.isValidating("b")]).toStrictEqual([
      true,
      true,
      false,
    ]);
    flush();
    expect(form.validating).toBe(true);
    call(calls, 0).resolve("error-a");
    await validation;
    expect([form.isValidating(), form.isValidating("a")]).toStrictEqual([false, false]);
    flush();
    expect(form.validating).toBe(false);
    expect(form.errors).toStrictEqual({ a: "error-a" });
  });

  test("returns to false when the rules reject, and the rejection reaches the caller", async () => {
    const form = mountForm({
      initialValues: { a: "" },
      validate: async () => {
        throw new Error("offline");
      },
    });

    await expect(form.validate()).rejects.toThrow("offline");
    expect(form.isValidating()).toBe(false);
  });
});

describe("a newer validation supersedes an older one", () => {
  test("the older form validation writes nothing and resolves with the newer result as soon as there is one", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "" }, validate: { a: rule } });

    const older = form.validate();
    const newer = form.validate();

    expect(call(calls, 0).signal.aborted).toBe(true);
    expect(call(calls, 1).signal.aborted).toBe(false);
    call(calls, 1).resolve("newer");
    expect(await newer).toStrictEqual({ hasErrors: true, errors: { a: "newer" } });
    expect(await older).toStrictEqual({ hasErrors: true, errors: { a: "newer" } });
    call(calls, 0).resolve("older");
    await settleMicrotasks();
    expect(form.isValidating()).toBe(false);
    flush();
    expect(form.errors).toStrictEqual({ a: "newer" });
  });

  test("each of two older form validations resolves with the newest result, also one whose own rule settled first", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "" }, validate: { a: rule } });

    const validations = [1, 2, 3].map(() => Promise.resolve(form.validate()));
    call(calls, 0).resolve("first");
    await settleMicrotasks();
    call(calls, 2).resolve("newest");

    const newest = { hasErrors: true, errors: { a: "newest" } };
    expect(await Promise.all(validations)).toStrictEqual([newest, newest, newest]);
  });

  test("an older form validation that two synchronous ones supersede at once resolves with the second result", async () => {
    const outcomes = [
      new Promise<{ a: string | null }>(() => undefined),
      { a: null },
      { a: "newest" },
    ];
    const form = mountForm({
      initialValues: { a: "" },
      validate: (): { a: string | null } | Promise<{ a: string | null }> =>
        outcomes.shift() ?? { a: null },
    });

    const older = form.validate();
    void form.validate();
    void form.validate();

    await expect(older).resolves.toStrictEqual({ hasErrors: true, errors: { a: "newest" } });
  });

  test("an older form validation rejects when the newest rejects", async () => {
    const outcomes = [new Promise<{ a: null }>(() => undefined), Promise.reject(new Error("off"))];
    const form = mountForm({
      initialValues: { a: "" },
      validate: (): Promise<{ a: null }> => outcomes.shift() ?? Promise.resolve({ a: null }),
    });

    const older = form.validate();
    const newer = form.validate();

    await expect(newer).rejects.toThrow("off");
    await expect(older).rejects.toThrow("off");
  });

  test.each([
    ["settled before it", [1, 0]],
    ["still runs", [0, 1]],
  ])(
    "a validation from before a reset waits for its own rule, then resolves with the newest one's result, which %s",
    async (_name, order) => {
      const { calls, rule } = pendingRule();
      const form = mountForm({ initialValues: { a: "" }, validate: { a: rule } });
      const heard: unknown[] = [];

      const before = Promise.resolve(form.validate()).then((result) => heard.push(result));
      form.reset();
      const after = form.validate();
      for (const index of order) {
        expect(heard).toStrictEqual([]);
        call(calls, index).resolve(index === 0 ? null : "newest");
        await settleMicrotasks();
      }

      const newest = { hasErrors: true, errors: { a: "newest" } };
      expect(await after).toStrictEqual(newest);
      expect(await before).toBe(1);
      expect(heard).toStrictEqual([newest]);
      flush();
      expect(form.errors).toStrictEqual({ a: "newest" });
    },
  );

  test.each([
    ["the form's validate()", "a field's validation", "validate", ["form", "field"]],
    ["a submit", "a field's validation", "submit", ["form", "field"]],
    ["a field's validation", "the form's validate()", "validate", ["field", "form"]],
    ["a field's validation", "a submit", "submit", ["field", "form"]],
  ] as const)(
    "%s, then %s, answered by one asynchronous function in the same tick, are told in that order, and the newer answer stays",
    async (_first, _second, kind, order) => {
      const batch = Promise.withResolvers<null>();
      const calls = { made: 0 };
      const form = mountForm({
        initialValues: { a: "", b: "" },
        validate: async () => {
          calls.made += 1;
          const answer = `answer ${calls.made}`;
          await batch.promise;
          return { a: answer, b: "both" };
        },
      });
      const heard: unknown[] = [];
      const start = {
        form: () => {
          if (kind === "submit") {
            form.onSubmit(
              () => {},
              ({ a }) => heard.push(["form", a]),
            )();
            return;
          }
          void Promise.resolve(form.validate()).then(({ errors }) =>
            heard.push(["form", errors.a]),
          );
        },
        field: () => {
          void Promise.resolve(form.validateField("a")).then(({ error }) =>
            heard.push(["field", error]),
          );
        },
      };
      for (const scope of order) start[scope]();
      batch.resolve(null);
      await settleMicrotasks();
      flush();

      expect(heard).toStrictEqual(order.map((scope, index) => [scope, `answer ${index + 1}`]));
      expect(form.errors).toStrictEqual({ a: "answer 2", b: "both" });
      expect(form.validating).toBe(false);
    },
  );

  test("a field with no rule, then the form, answered by asynchronous rules in the same tick, are told in that order", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({
      initialValues: { a: "", b: "", c: "" },
      validate: { a: rule, b: rule },
    });
    const heard: string[] = [];

    void Promise.resolve(form.validateField("c")).then(() => heard.push("field"));
    void Promise.resolve(form.validate()).then(() => heard.push("form"));
    for (const each of calls) each.resolve("no");
    await settleMicrotasks();

    expect(heard).toStrictEqual(["field", "form"]);
  });

  test("a field's validation that answers at once stays synchronous after the form's validation was rejected", async () => {
    const form = mountForm({
      initialValues: { a: "" },
      validate: ({ a }) => (a === "" ? Promise.reject(new Error("offline")) : { a: "taken" }),
    });

    await expect(form.validate()).rejects.toThrow("offline");
    form.setFieldValue("a", "x");

    expect(form.validateField("a")).toStrictEqual({ hasError: true, error: "taken" });
  });

  test("a field's rule that answers at once stays synchronous while the form's validation by rules settles", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({
      initialValues: { a: "", b: "" },
      validate: { a: rule, b: (value) => (value === "" ? "required" : null) },
    });

    const validation = form.validate();
    call(calls, 0).resolve(null);
    const settling = { ended: false };
    void Promise.resolve(validation).then(() => {
      settling.ended = true;
    });
    const answers: unknown[] = [];
    while (!settling.ended && answers.length < 1000) {
      answers.push(form.validateField("b"));
      await Promise.resolve();
    }

    expect(settling.ended).toBe(true);
    expect(answers).toStrictEqual(answers.map(() => ({ hasError: true, error: "required" })));
    expect(await validation).toStrictEqual({ hasErrors: true, errors: { b: "required" } });
  });

  test("a validation from before a reset resolves with its own result when no later one started", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "" }, validate: { a: rule } });

    const before = form.validate();
    form.reset();
    call(calls, 0).resolve("own");

    expect(await before).toStrictEqual({ hasErrors: true, errors: { a: "own" } });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("an older field validation that settles last writes nothing", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "" }, validate: { a: rule } });

    const older = form.validateField("a");
    const newer = form.validateField("a");
    call(calls, 1).resolve(null);
    await newer;
    call(calls, 0).resolve("stale");

    expect(await older).toStrictEqual({ hasError: false, error: null, superseded: true });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("a synchronous result supersedes a pending asynchronous one and validating returns to false", async () => {
    const pending: Pending[] = [];
    const form = mountForm({
      initialValues: { a: "slow" },
      validate: {
        a: (value: string, _values: unknown, _path: string, signal: AbortSignal) =>
          value === "slow"
            ? new Promise<string | null>((resolve) => {
                pending.push({ value, signal, resolve });
              })
            : "now",
      },
    });

    const slow = form.validate();
    form.setFieldValue("a", "fast");

    expect(form.validate()).toStrictEqual({ hasErrors: true, errors: { a: "now" } });
    expect(form.isValidating()).toBe(false);
    expect(await slow).toStrictEqual({ hasErrors: true, errors: { a: "now" } });
    call(pending, 0).resolve("late");
    await settleMicrotasks();
    flush();
    expect(form.errors).toStrictEqual({ a: "now" });
  });

  test("reset aborts every validation, so none of their results writes", async () => {
    const { calls, rule } = pendingRule();
    const form = mountForm({ initialValues: { a: "", b: "" }, validate: { a: rule, b: rule } });

    const whole = form.validate();
    const field = form.validateField("a");
    form.reset();

    expect(calls.map(({ signal }) => signal.aborted)).toStrictEqual([true, true, true]);
    expect(form.isValidating()).toBe(false);
    for (const each of calls) each.resolve("late");
    expect(await whole).toStrictEqual({ hasErrors: true, errors: { a: "late", b: "late" } });
    expect(await field).toStrictEqual({ hasError: false, error: null, superseded: true });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("disposing the form aborts its validations, and a result after that writes nothing", async () => {
    const { calls, rule } = pendingRule();
    const made = createRoot((dispose) => ({
      dispose,
      form: createForm({ initialValues: { a: "" }, validate: { a: rule } }),
    }));

    const validation = made.form.validate();
    made.dispose();
    call(calls, 0).resolve("late");

    expect(call(calls, 0).signal.aborted).toBe(true);
    expect(await validation).toStrictEqual({ hasErrors: true, errors: { a: "late" } });
    expect(made.form.errors).toStrictEqual({});
  });

  test("a field's validation after the form is disposed does not wait for the form's", async () => {
    const answers: ((errors: Record<string, string>) => void)[] = [];
    const made = createRoot((dispose) => ({
      dispose,
      form: createForm({
        initialValues: { a: "" },
        validate: () =>
          new Promise<Record<string, string>>((resolve) => {
            answers.push(resolve);
          }),
      }),
    }));
    made.dispose();
    const heard: unknown[] = [];

    void made.form.validate();
    void Promise.resolve(made.form.validateField("a")).then((result) => heard.push(result));
    answers[1]?.({ a: "late" });
    await settleMicrotasks();

    expect(heard).toStrictEqual([{ hasError: false, error: null, superseded: true }]);
  });
});
