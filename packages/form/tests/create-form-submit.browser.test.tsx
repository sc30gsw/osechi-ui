import { createRoot, flush } from "solid-js";
import { render } from "@solidjs/web";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import {
  createForm,
  type CreateFormReturn,
  schemaResolver,
  type StandardSchema,
} from "#/src/index.ts";
import { disposeOnUnmount, mountForm, settleMicrotasks, unmount } from "#/tests/support/harness.ts";
import { at, deferred, nextTask, submitEvent } from "#/tests/support/submits.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const fruits = {
  banana: (value: string) => (value !== "test-banana" ? "invalid banana" : null),
  orange: (value: string) => (value !== "test-orange" ? "invalid orange" : null),
};

type Checked = { a: string | null };

function checkedForm(validate: (values: { a: string }) => Checked | Promise<Checked>) {
  return mountForm({ initialValues: { a: "sent" }, validate });
}

type CheckedForm = ReturnType<typeof checkedForm>;

function rejections(): unknown[] {
  const seen: unknown[] = [];
  const listener = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    seen.push(event.reason);
  };
  window.addEventListener("unhandledrejection", listener, { capture: true });
  disposeOnUnmount(() => {
    window.removeEventListener("unhandledrejection", listener, { capture: true });
  });
  return seen;
}

function renderForm(
  form: Pick<CreateFormReturn<{ first: string; second: string }>, "onSubmit" | "getInputProps">,
  handleSubmit: () => void,
) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input {...form.getInputProps("first")} />
        <input {...form.getInputProps("second")} />
        <button type="submit">Send</button>
      </form>
    ),
    host,
  );
  disposeOnUnmount(() => {
    dispose();
    host.remove();
  });
  const element = host.querySelector("form");
  const inputs = Array.from(host.querySelectorAll("input"));
  if (element === null || inputs.length !== 2) throw new Error("the form did not render");
  return { element, inputs };
}

describe("onSubmit", () => {
  test("calls handleSubmit with the values and the event when every value is valid", () => {
    const form = mountForm({ initialValues: { banana: "test banana", apple: "test apple" } });
    const event = submitEvent();
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    form.onSubmit(handleSubmit, handleFailure)(event);

    expect(event.defaultPrevented).toBe(true);
    expect(handleFailure).not.toHaveBeenCalled();
    expect(handleSubmit).toHaveBeenCalledWith(
      { banana: "test banana", apple: "test apple" },
      event,
    );
  });

  test("calls handleFailure with the errors, the values and the event when a value is invalid", () => {
    const form = mountForm({ initialValues: { banana: "", orange: "" }, validate: fruits });
    const event = submitEvent();
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    form.onSubmit(handleSubmit, handleFailure)(event);

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(handleFailure).toHaveBeenCalledWith(
      { banana: "invalid banana", orange: "invalid orange" },
      { banana: "", orange: "" },
      event,
    );
    flush();
    expect(form.errors).toStrictEqual({ banana: "invalid banana", orange: "invalid orange" });
    form.setValues({ banana: "test-banana", orange: "test-orange" });
    form.onSubmit(handleSubmit)(event);
    expect(handleSubmit).toHaveBeenCalledWith(
      { banana: "test-banana", orange: "test-orange" },
      event,
    );
  });

  test("can be called without an event", () => {
    const form = mountForm({ initialValues: { a: 1 } });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)();

    expect(handleSubmit).toHaveBeenCalledWith({ a: 1 }, undefined);
  });

  test("hands handleSubmit the transformed values", () => {
    const form = mountForm({
      initialValues: { a: "1", b: 1 },
      transformValues: (values) => ({ a: Number(values.a), b: values.b.toString() }),
    });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)(submitEvent());

    expect(handleSubmit).toHaveBeenCalledWith({ a: 1, b: "1" }, expect.any(Event));
  });

  test("a synchronous Standard Schema that fails blocks handleSubmit", () => {
    const schema: StandardSchema = {
      "~standard": {
        validate: () => ({ issues: [{ message: "Name too short", path: ["name"] }] }),
      },
    };
    const form = mountForm({
      initialValues: { name: "" },
      validate: schemaResolver(schema, { sync: true }),
    });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)(submitEvent());

    expect(handleSubmit).not.toHaveBeenCalled();
  });

  test("waits for asynchronous rules and hands handleSubmit the values it validated", async () => {
    const pending = deferred();
    const form = mountForm({
      initialValues: { a: "first" },
      validate: { a: () => pending.promise },
    });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)(submitEvent());
    form.setFieldValue("a", "edited");
    pending.resolve(null);

    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({ a: "first" }, expect.any(Event));
    });
  });

  test("a submit that a second submit supersedes calls neither handler", async () => {
    const pending = [deferred(), deferred()];
    let calls = 0;
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: (): Promise<string | null> => at(pending, calls++).promise },
    });
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    form.onSubmit(handleSubmit, handleFailure)(submitEvent());
    form.onSubmit(handleSubmit, handleFailure)(submitEvent());
    at(pending, 0).resolve(null);
    await Promise.resolve();
    at(pending, 1).resolve("invalid");

    await vi.waitFor(() => {
      expect(handleFailure).toHaveBeenCalledTimes(1);
    });
    expect(handleSubmit).not.toHaveBeenCalled();
    flush();
    expect(form.submitting).toBe(false);
  });

  test.each([
    ["valid", null, 1, 0],
    ["invalid", "bad", 0, 1],
  ] as const)(
    "a submit that validate() supersedes goes on with the newest result, %s, and the values it judged",
    async (_name, error, succeeded, failed) => {
      const pending = [deferred(), deferred()];
      let calls = 0;
      const form = mountForm({
        initialValues: { a: "first" },
        validate: { a: (): Promise<string | null> => at(pending, calls++).promise },
      });
      const handleSubmit = vi.fn();
      const handleFailure = vi.fn();

      form.onSubmit(handleSubmit, handleFailure)(submitEvent());
      form.setFieldValue("a", "edited");
      void form.validate();
      at(pending, 1).resolve(error);
      await settleMicrotasks();
      at(pending, 0).resolve(null);
      await settleMicrotasks();

      expect(handleSubmit).toHaveBeenCalledTimes(succeeded);
      expect(handleFailure).toHaveBeenCalledTimes(failed);
      expect(
        error === null ? handleSubmit.mock.calls[0]?.[0] : handleFailure.mock.calls[0]?.[1],
      ).toStrictEqual({ a: "edited" });
      flush();
      expect(form.submitting).toBe(false);
    },
  );

  test("a submit that two synchronous validate() supersede at once decides on the second, and hands over the values it judged", async () => {
    const form = checkedForm((values) =>
      values.a === "sent" ? new Promise(() => undefined) : { a: values.a === "" ? "empty" : null },
    );
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    form.onSubmit(handleSubmit, handleFailure)();
    form.setFieldValue("a", "passes");
    void form.validate();
    form.setFieldValue("a", "");
    void form.validate();
    await settleMicrotasks();

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(handleFailure.mock.calls).toStrictEqual([[{ a: "empty" }, { a: "" }, undefined]]);
    flush();
    expect(form.submitting).toBe(false);
  });

  test("a submit decides on a validate() that starts as soon as the one before it has answered", async () => {
    const form = checkedForm(({ a }) =>
      a === "sent"
        ? new Promise(() => undefined)
        : a === "passes"
          ? Promise.resolve({ a: null })
          : { a: "empty" },
    );
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    form.onSubmit(handleSubmit, handleFailure)();
    form.setFieldValue("a", "passes");
    await form.validate();
    form.setFieldValue("a", "");
    void form.validate();
    await settleMicrotasks();

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(handleFailure.mock.calls).toStrictEqual([[{ a: "empty" }, { a: "" }, undefined]]);
  });

  test("a submit ends without a handler when the validate() it waits for rejects, and reports no later rejection of its own", async () => {
    const own = Promise.withResolvers<{ a: string | null }>();
    const outcomes = [own.promise, Promise.reject(new Error("rejected"))];
    const surfaced = rejections();
    const form = mountForm({
      initialValues: { a: "" },
      validate: (): Promise<{ a: string | null }> => at(outcomes, 0),
    });
    const handler = vi.fn();

    form.onSubmit(handler, handler)();
    void outcomes.shift();
    await expect(form.validate()).rejects.toThrow("rejected");
    flush();
    expect(form.submitting).toBe(false);
    own.reject(new Error("late"));
    await nextTask();
    expect(handler).not.toHaveBeenCalled();
    expect(surfaced).toStrictEqual([]);
  });

  test.each([
    ["a second submit", (form: CheckedForm) => form.onSubmit(() => undefined)()],
    ["a reset", (form: CheckedForm) => form.reset()],
    ["a validate() that decided it", (form: CheckedForm) => form.validate()],
    ["the end of its form", unmount],
  ])("a submit whose rule rejects after %s surfaces no rejection", async (_name, supersede) => {
    const own = Promise.withResolvers<Checked>();
    const outcomes = [own.promise, Promise.resolve({ a: null })];
    const form = checkedForm(() => outcomes.shift() ?? { a: null });
    const surfaced = rejections();

    form.onSubmit(() => undefined)();
    supersede(form);
    await settleMicrotasks();
    own.reject(new Error("late"));
    await nextTask();

    expect(surfaced).toStrictEqual([]);
  });

  test("a submit whose rule rejects while it waits for a validate() surfaces the rejection and goes on with the newer result", async () => {
    const own = Promise.withResolvers<Checked>();
    const newer = Promise.withResolvers<Checked>();
    const outcomes = [own.promise, newer.promise];
    const form = checkedForm(() => outcomes.shift() ?? { a: null });
    const handleSubmit = vi.fn();
    const surfaced = rejections();

    form.onSubmit(handleSubmit)();
    void form.validate();
    own.reject(new Error("late"));
    await nextTask();
    expect(surfaced).toStrictEqual([new Error("late")]);
    flush();
    expect(form.submitting).toBe(true);
    newer.resolve({ a: null });
    await settleMicrotasks();

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    flush();
    expect(form.submitting).toBe(false);
  });

  test("a reset right after a newer validate() has answered drops the submit that waits for it, past a validate() that threw", async () => {
    const own = Promise.withResolvers<Checked>();
    const newer = Promise.withResolvers<Checked>();
    const outcomes = [
      () => own.promise,
      () => {
        throw new Error("thrown");
      },
      () => newer.promise,
    ];
    const form = checkedForm(() => outcomes.shift()?.() ?? { a: null });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)();
    expect(() => form.validate()).toThrow("thrown");
    const reset = Promise.resolve(form.validate()).then(() => {
      form.reset();
    });
    own.resolve({ a: null });
    await settleMicrotasks();
    newer.resolve({ a: null });
    await reset;
    await settleMicrotasks();

    expect(handleSubmit).not.toHaveBeenCalled();
    flush();
    expect(form.submitting).toBe(false);
  });

  test("a second submit whose rule throws at once leaves the first to its own result", async () => {
    const own = Promise.withResolvers<Checked>();
    const form = checkedForm((values) => {
      if (values.a === "") throw new Error("thrown");
      return own.promise;
    });
    const first = vi.fn();
    const second = vi.fn();

    form.onSubmit(first)();
    form.setFieldValue("a", "");
    expect(() => form.onSubmit(second)()).toThrow("thrown");
    flush();
    expect(form.submitting).toBe(true);
    own.resolve({ a: null });
    await settleMicrotasks();

    expect(first).toHaveBeenCalledExactlyOnceWith({ a: "sent" }, undefined);
    expect(second).not.toHaveBeenCalled();
    flush();
    expect(form.submitting).toBe(false);
  });

  test.each([
    ["resets the form", (form: CheckedForm) => form.reset(), 0],
    ["submits again", (form: CheckedForm, handle: () => void) => form.onSubmit(handle)(), 1],
  ] as const)(
    "a second submit whose rule %s and then throws leaves the first dropped",
    async (_name, act, calls) => {
      const own = Promise.withResolvers<Checked>();
      const nested = vi.fn();
      const steps = [
        () => own.promise,
        () => {
          act(form, nested);
          throw new Error("thrown");
        },
      ];
      const form: CheckedForm = checkedForm(() => steps.shift()?.() ?? { a: null });
      const first = vi.fn();

      form.onSubmit(first)();
      expect(() => form.onSubmit(first)()).toThrow("thrown");
      flush();
      expect(form.submitting).toBe(false);
      own.resolve({ a: null });
      await settleMicrotasks();

      expect(first).not.toHaveBeenCalled();
      expect(nested).toHaveBeenCalledTimes(calls);
    },
  );

  test("a validate() that throws at once leaves the waiting submit and the older validate() their own result", async () => {
    const pending = [deferred(), deferred()];
    let calls = 0;
    const form = mountForm({
      initialValues: { a: "first" },
      validate: (values: { a: string }): Promise<{ a: string | null }> => {
        if (values.a === "") throw new Error("thrown");
        return at(pending, calls++).promise.then((a) => ({ a }));
      },
    });
    const handleSubmit = vi.fn();
    const handleFailure = vi.fn();

    const older = form.validate();
    form.setFieldValue("a", "");
    expect(() => form.validate()).toThrow("thrown");
    at(pending, 0).resolve("own");
    expect(await older).toStrictEqual({ hasErrors: true, errors: { a: "own" } });

    form.setFieldValue("a", "sent");
    form.onSubmit(handleSubmit, handleFailure)();
    form.setFieldValue("a", "");
    expect(() => form.validate()).toThrow("thrown");
    flush();
    expect([form.submitting, form.validating]).toStrictEqual([true, false]);
    at(pending, 1).resolve(null);
    await settleMicrotasks();

    expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({ a: "sent" }, undefined);
    expect(handleFailure).not.toHaveBeenCalled();
    flush();
    expect(form.submitting).toBe(false);
  });

  test("an older validate() gets the result of the submit that supersedes it, also when its handler throws", async () => {
    const form = mountForm({
      initialValues: { a: "slow" },
      validate: {
        a: (value: string) =>
          value === "slow" ? new Promise<string | null>(() => undefined) : "bad",
      },
    });

    const older = form.validate();
    form.setFieldValue("a", "");
    expect(() => {
      form.onSubmit(
        () => undefined,
        () => {
          throw new Error("broken");
        },
      )();
    }).toThrow("broken");

    expect(await Promise.race([older, settleMicrotasks()])).toStrictEqual({
      hasErrors: true,
      errors: { a: "bad" },
    });
    flush();
    expect(form.submitting).toBe(false);
  });

  test("a validate() called in a submit handler is superseded by a later one, whose result it gets", async () => {
    const pending = [deferred(), deferred()];
    let calls = 0;
    const form = mountForm({
      initialValues: { a: "sent" },
      validate: {
        a: (value: string) => (value === "sent" ? null : at(pending, calls++).promise),
      },
    });
    const inner: unknown[] = [];

    form.onSubmit(() => {
      form.setFieldValue("a", "saved");
      inner.push(form.validate());
    })();
    const later = form.validate();
    at(pending, 1).resolve("newest");

    const newest = { hasErrors: true, errors: { a: "newest" } };
    expect(await later).toStrictEqual(newest);
    expect(await Promise.race([at(inner, 0), settleMicrotasks()])).toStrictEqual(newest);
  });

  test("validations a rule starts and an older one get the result of the newest", async () => {
    const pending = [deferred(), deferred(), deferred()];
    let calls = 0;
    const inner: unknown[] = [];
    const form = mountForm({
      initialValues: { a: "" },
      validate: (): Promise<{ a: string | null }> => {
        const own = at(pending, calls++);
        if (calls === 2) inner.push(form.validate());
        return own.promise.then((a) => ({ a }));
      },
    });

    const older = form.validate();
    const outer = form.validate();
    at(pending, 2).resolve("newest");
    await settleMicrotasks();

    const newest = { hasErrors: true, errors: { a: "newest" } };
    expect(
      await Promise.race([Promise.all([older, outer, at(inner, 0)]), settleMicrotasks()]),
    ).toStrictEqual([newest, newest, newest]);
    flush();
    expect(form.errors).toStrictEqual({ a: "newest" });
  });

  test("a submit whose form is disposed calls neither handler", async () => {
    const pending = deferred();
    const made = createRoot((dispose) => ({
      dispose,
      form: createForm({
        initialValues: { a: "slow" },
        validate: { a: (value: string) => (value === "slow" ? pending.promise : null) },
      }),
    }));
    const handler = vi.fn();

    made.form.onSubmit(handler, handler)();
    made.dispose();
    pending.resolve(null);
    await settleMicrotasks();
    made.form.setFieldValue("a", "fast");
    made.form.onSubmit(handler, handler)();

    expect(handler).not.toHaveBeenCalled();
  });

  test("a handleSubmit that throws once validate() decided its submit leaves that validate() to resolve", async () => {
    const pending = deferred();
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: () => pending.promise },
    });
    const unhandled = new Promise<unknown>((resolve) => {
      const listener = (event: PromiseRejectionEvent) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        resolve(event.reason);
      };
      window.addEventListener("unhandledrejection", listener, { capture: true, once: true });
      disposeOnUnmount(() => {
        window.removeEventListener("unhandledrejection", listener, { capture: true });
      });
    });

    form.onSubmit(() => {
      throw new Error("broken");
    })();
    const validation = form.validate();
    pending.resolve(null);

    expect(await validation).toStrictEqual({ hasErrors: false, errors: {} });
    expect(await unhandled).toStrictEqual(new Error("broken"));
    flush();
    expect(form.submitting).toBe(false);
  });

  test("a reset during validation drops the submit and submitting is false at once", async () => {
    const pending = deferred();
    const form = mountForm({ initialValues: { a: "" }, validate: { a: () => pending.promise } });
    const handleSubmit = vi.fn();

    form.onSubmit(handleSubmit)(submitEvent());
    flush();
    expect(form.submitting).toBe(true);
    form.reset();
    flush();
    expect(form.submitting).toBe(false);
    pending.resolve(null);
    await settleMicrotasks();
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});

describe("submitting", () => {
  test("is true until an asynchronous handleSubmit settles", async () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });
    const done = Promise.withResolvers<void>();

    expect(form.submitting).toBe(false);
    form.onSubmit(() => done.promise)();
    flush();
    expect(form.submitting).toBe(true);
    done.resolve();
    await vi.waitFor(() => {
      flush();
      expect(form.submitting).toBe(false);
    });
  });

  test("stays true while a second submit is in flight after the first settles", async () => {
    const form = mountForm({ initialValues: { a: 1 } });
    const first = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    const handlers = [first.promise, second.promise];

    form.onSubmit(() => handlers.shift())();
    form.onSubmit(() => handlers.shift())();
    first.resolve();
    await first.promise;
    await Promise.resolve();
    flush();
    expect(form.submitting).toBe(true);
    second.resolve();
    await vi.waitFor(() => {
      flush();
      expect(form.submitting).toBe(false);
    });
  });

  test("is false at once after a reset, and the end of a submit from before it leaves a later one in flight", async () => {
    const form = mountForm({ initialValues: { a: 1 } });
    const first = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    const handlers = [first.promise, second.promise];
    const submit = form.onSubmit(() => handlers.shift());

    submit();
    form.reset();
    flush();
    expect(form.submitting).toBe(false);
    submit();
    first.resolve();
    await settleMicrotasks();
    flush();
    expect(form.submitting).toBe(true);
    second.resolve();
    await settleMicrotasks();
    flush();
    expect(form.submitting).toBe(false);
  });

  test("returns to false when handleSubmit throws, and the error reaches the caller", () => {
    const form = mountForm({ initialValues: { a: 1 } });

    expect(() =>
      form.onSubmit(() => {
        throw new Error("broken");
      })(),
    ).toThrow("broken");
    flush();
    expect(form.submitting).toBe(false);
  });

  test("can be set by hand", () => {
    const form = mountForm({ initialValues: { a: 1, b: 2 } });

    form.setSubmitting(true);
    flush();
    expect(form.submitting).toBe(true);
    form.setSubmitting((current) => !current);
    flush();
    expect(form.submitting).toBe(false);
  });
});

describe("focus on a failed submit", () => {
  test("moves to the first field with an error, in document order", () => {
    const form = mountForm({
      initialValues: { first: "ok", second: "" },
      validate: {
        first: (value: string) => (value === "" ? "required" : null),
        second: () => "bad",
      },
    });
    const { element, inputs } = renderForm(form, () => undefined);

    element.requestSubmit();

    expect(document.activeElement).toBe(at(inputs, 1));
    form.setFieldValue("first", "");
    element.requestSubmit();
    expect(document.activeElement).toBe(at(inputs, 0));
  });

  test("moves to the first field with an error once asynchronous rules settle", async () => {
    const form = mountForm({
      initialValues: { first: "", second: "" },
      validate: { second: async () => "bad" },
    });
    const { element, inputs } = renderForm(form, () => undefined);

    element.requestSubmit();

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(at(inputs, 1));
    });
  });

  test("moves to the row that an error followed while its validation ran", async () => {
    const gates: ((error: string | null) => void)[] = [];
    const form = mountForm({
      initialValues: { items: [{ id: "a" }, { id: "b" }] },
      validate: {
        items: { id: () => new Promise<string | null>((resolve) => gates.push(resolve)) },
      },
    });
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <form onSubmit={form.onSubmit(() => undefined)}>
          <input {...form.getInputProps("items.0.id")} />
          <input {...form.getInputProps("items.1.id")} />
        </form>
      ),
      host,
    );
    disposeOnUnmount(() => {
      dispose();
      host.remove();
    });

    host.querySelector("form")?.requestSubmit();
    form.reorderListItem("items", { from: 0, to: 1 });
    for (const [index, open] of gates.splice(0).entries()) open(index === 0 ? "bad" : null);

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(host.querySelectorAll("input")[1]);
    });
  });

  test("stays where it is with focusFirstErrorOnSubmit false", () => {
    const form = mountForm({
      initialValues: { first: "", second: "" },
      validate: { first: () => "bad" },
      focusFirstErrorOnSubmit: false,
    });
    const { element, inputs } = renderForm(form, () => undefined);
    at(inputs, 1).focus();

    element.requestSubmit();

    expect(document.activeElement).toBe(at(inputs, 1));
  });

  test("finds the field of a named form by its data-path, from a submit button's click", () => {
    const form = mountForm({
      name: "profile",
      initialValues: { first: "", second: "" },
      validate: { second: () => "bad" },
    });
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <form>
          <input {...form.getInputProps("first")} />
          <input {...form.getInputProps("second")} />
          <button type="button" onClick={form.onSubmit(() => undefined)}>
            Send
          </button>
        </form>
      ),
      host,
    );
    disposeOnUnmount(() => {
      dispose();
      host.remove();
    });

    host.querySelector("button")?.click();

    expect(document.activeElement).toBe(host.querySelectorAll("input")[1]);
    expect(document.activeElement?.getAttribute("data-path")).toBe("profile-second");
  });
});

describe("onReset", () => {
  test("prevents the default and resets the form", () => {
    const form = mountForm({
      clearInputErrorOnChange: false,
      initialValues: { a: 1, b: 2 },
      initialErrors: { a: "error-a", b: "error-b" },
    });
    const event = new Event("reset", { cancelable: true });

    form.setValues({ a: 10, b: 20 });
    flush();
    expect(form.errors).toStrictEqual({ a: "error-a", b: "error-b" });
    form.onReset(event);

    expect(event.defaultPrevented).toBe(true);
    expect(form.getValues()).toStrictEqual({ a: 1, b: 2 });
    flush();
    expect(form.errors).toStrictEqual({});
  });
});
