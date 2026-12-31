import { createEffect, createRoot, flush } from "solid-js";
import { render } from "@solidjs/web";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { createForm, FORM_INDEX } from "#/src/index.ts";
import { mount, mountForm } from "#/tests/support/harness.ts";

const atLeastTwo = (error: string) => (value: string) => (value.length < 2 ? error : null);

const hosts: (() => void)[] = [];

afterEach(() => {
  for (const dispose of hosts.splice(0)) dispose();
  vi.useRealTimers();
});

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("validateInputOnChange", () => {
  test("true validates each changed field", () => {
    const form = mountForm({
      validateInputOnChange: true,
      initialValues: { a: "", b: "" },
      validate: { a: atLeastTwo("error-a"), b: atLeastTwo("error-b") },
    });

    form.setFieldValue("a", "1");
    flush();
    expect(form.errors).toStrictEqual({ a: "error-a" });
    form.setFieldValue("b", "1");
    flush();
    expect(form.errors).toStrictEqual({ a: "error-a", b: "error-b" });
    form.setFieldValue("a", "valid");
    form.setFieldValue("b", "valid");
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("a synchronous validation of a field re-runs no isDirty or isTouched reader beyond the edit's", () => {
    const form = mountForm({
      validateInputOnChange: true,
      initialValues: { a: "" },
      validate: { a: atLeastTwo("error-a") },
    });
    const reads = mount(() => {
      const count = { runs: 0 };
      createEffect(
        () => {
          count.runs += 1;
          return [form.isDirty(), form.isTouched()];
        },
        () => undefined,
      );
      return count;
    });
    const before = reads.runs;

    form.setFieldValue("a", "1");
    flush();
    expect(reads.runs).toBe(before + 1);
    form.validateField("a");
    form.validateField("a");
    flush();

    expect(reads.runs).toBe(before + 1);
    expect(form.errors).toStrictEqual({ a: "error-a" });
  });

  test("a list validates only the paths it names", () => {
    const form = mountForm({
      validateInputOnChange: ["a"],
      initialValues: { a: "", b: "" },
      validate: { a: atLeastTwo("error-a"), b: atLeastTwo("error-b") },
    });

    form.setFieldValue("a", "1");
    form.setFieldValue("b", "1");
    flush();
    expect(form.errors).toStrictEqual({ a: "error-a" });
    form.setFieldValue("a", "valid");
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("validates a nested field", () => {
    const form = mountForm({
      validateInputOnChange: true,
      initialValues: { nested: { a: "", b: "" } },
      validate: { nested: { a: atLeastTwo("error-a"), b: atLeastTwo("error-b") } },
    });

    form.setFieldValue("nested.a", "1");
    form.setFieldValue("nested.b", "1");
    flush();
    expect(form.errors).toStrictEqual({ "nested.a": "error-a", "nested.b": "error-b" });
  });

  test("a list names list items with FORM_INDEX", () => {
    const form = mountForm({
      validateInputOnChange: [`jobs.${FORM_INDEX}.title`],
      initialValues: { jobs: [{ title: "", note: "" }] },
      validate: { jobs: { title: atLeastTwo("error-title"), note: atLeastTwo("error-note") } },
    });

    form.setFieldValue("jobs.0.title", "x");
    form.setFieldValue("jobs.0.note", "x");
    flush();
    expect(form.errors).toStrictEqual({ "jobs.0.title": "error-title" });
  });

  test("a list names one list item by its index, and FORM_INDEX beside an index", () => {
    const job = () => ({ title: "", tags: [{ name: "" }, { name: "" }] });
    const form = mountForm({
      validateInputOnChange: ["jobs.0.title", `jobs.${FORM_INDEX}.tags.0.name`],
      initialValues: { jobs: [job(), job()] },
      validate: {
        jobs: { title: atLeastTwo("error-title"), tags: { name: atLeastTwo("error-tag") } },
      },
    });

    for (const path of [
      "jobs.0.title",
      "jobs.1.title",
      "jobs.1.tags.0.name",
      "jobs.1.tags.1.name",
    ]) {
      form.setFieldValue(path, "x");
    }
    flush();
    expect(form.errors).toStrictEqual({
      "jobs.0.title": "error-title",
      "jobs.1.tags.0.name": "error-tag",
    });
  });

  test("a write that changes nothing validates nothing and keeps the field's error", () => {
    const rule = vi.fn(atLeastTwo("error-a"));
    const form = mountForm({
      validateInputOnChange: true,
      initialValues: { a: "1" },
      initialErrors: { a: "kept" },
      validate: { a: rule },
    });

    form.setFieldValue("a", "1");

    expect(rule).not.toHaveBeenCalled();
    flush();
    expect(form.errors).toStrictEqual({ a: "kept" });
  });
});

describe("validateInputOnBlur", () => {
  test("validates the fields it names when their input loses focus", () => {
    const form = mountForm({
      initialValues: { firstName: "", lastName: "" },
      validate: {
        firstName: atLeastTwo("first-name-error"),
        lastName: atLeastTwo("last-name-error"),
      },
      validateInputOnBlur: ["firstName"],
    });
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <>
          <input {...form.getInputProps("firstName")} />
          <input {...form.getInputProps("lastName")} />
        </>
      ),
      host,
    );
    hosts.push(() => {
      dispose();
      host.remove();
    });
    const [first, last] = Array.from(host.querySelectorAll("input"));
    if (first === undefined || last === undefined) throw new Error("the inputs did not render");

    first.focus();
    typeInto(first, "a");
    flush();
    expect(form.errors).toStrictEqual({});
    last.focus();
    flush();
    expect(form.errors).toStrictEqual({ firstName: "first-name-error" });
    typeInto(last, "a");
    first.focus();
    flush();
    expect(form.errors).toStrictEqual({ firstName: "first-name-error" });
    typeInto(first, "abc");
    last.focus();
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("validates the list item a path names by its index, and every item FORM_INDEX names", () => {
    const form = mountForm({
      initialValues: {
        jobs: [
          { title: "", note: "" },
          { title: "", note: "" },
        ],
      },
      validate: { jobs: { title: atLeastTwo("error-title"), note: atLeastTwo("error-note") } },
      validateInputOnBlur: ["jobs.0.title", `jobs.${FORM_INDEX}.note`],
    });

    for (const path of ["jobs.0.title", "jobs.1.title", "jobs.1.note"]) {
      form.getInputProps(path).onBlur?.();
    }
    flush();
    expect(form.errors).toStrictEqual({
      "jobs.0.title": "error-title",
      "jobs.1.note": "error-note",
    });
  });

  test("onBlur and onFocus are there unless withFocus is false", () => {
    const form = mountForm({ initialValues: { a: "" } });

    expect(typeof form.getInputProps("a").onBlur).toBe("function");
    expect(form.getInputProps("a", { withFocus: false }).onBlur).toBeUndefined();
    expect(form.getInputProps("a", { type: "radio", value: "x" }).onBlur).toBeUndefined();
  });

  test("a blur validates nothing unless the option names the field", () => {
    const rule = vi.fn(atLeastTwo("error"));
    const form = mountForm({ initialValues: { a: "", b: "" }, validate: { a: rule, b: rule } });

    form.getInputProps("a").onBlur?.();

    expect(rule).not.toHaveBeenCalled();
  });
});

describe("validateDebounce", () => {
  test("debounces validation on change and restarts the wait on each change", () => {
    vi.useFakeTimers();
    const rule = vi.fn(() => null);
    const form = mountForm({
      initialValues: { name: "" },
      validateInputOnChange: true,
      validateDebounce: 100,
      validate: { name: rule },
    });

    form.setFieldValue("name", "a");
    vi.advanceTimersByTime(50);
    expect(rule).not.toHaveBeenCalled();
    form.setFieldValue("name", "ab");
    vi.advanceTimersByTime(60);
    expect(rule).not.toHaveBeenCalled();
    vi.advanceTimersByTime(50);
    expect(rule).toHaveBeenCalledTimes(1);
    expect(rule).toHaveBeenLastCalledWith("ab", { name: "ab" }, "name", expect.any(AbortSignal));
  });

  test("debounces validation on blur", () => {
    vi.useFakeTimers();
    const form = mountForm({
      initialValues: { name: "" },
      validateInputOnBlur: true,
      validateDebounce: 100,
      validate: { name: atLeastTwo("short") },
    });

    form.getInputProps("name").onBlur?.();
    expect(form.getValues()).toStrictEqual({ name: "" });
    flush();
    expect(form.errors).toStrictEqual({});
    vi.advanceTimersByTime(100);
    flush();
    expect(form.errors).toStrictEqual({ name: "short" });
  });

  test("a change clears the error of its field and shows it as validating while it waits", () => {
    vi.useFakeTimers();
    const form = mountForm({
      initialValues: { name: "", other: "" },
      initialErrors: { name: "old", other: "kept" },
      validateInputOnChange: true,
      validateDebounce: 100,
      validate: { name: atLeastTwo("short") },
    });

    form.setFieldValue("name", "a");
    flush();
    expect(form.errors).toStrictEqual({ other: "kept" });
    expect(form.isValidating("name")).toBe(true);
    expect(form.isValidating("other")).toBe(false);
    expect(form.validating).toBe(true);

    vi.advanceTimersByTime(100);
    flush();
    expect(form.errors).toStrictEqual({ name: "short", other: "kept" });
    expect(form.validating).toBe(false);
  });

  test("an error set while a field waits goes when its asynchronous validation starts", () => {
    vi.useFakeTimers();
    const form = mountForm({
      initialValues: { name: "" },
      validateInputOnChange: true,
      validateDebounce: 100,
      validate: { name: () => new Promise<string>(() => {}) },
    });

    form.setFieldValue("name", "a");
    form.setFieldError("name", "set meanwhile");
    flush();
    expect(form.errors).toStrictEqual({ name: "set meanwhile" });

    vi.advanceTimersByTime(100);
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("a change that waits aborts the validation in flight of its field, whose late result writes nothing", async () => {
    vi.useFakeTimers();
    const gates: { signal: AbortSignal; open: (error: string) => void }[] = [];
    const form = mountForm({
      initialValues: { name: "" },
      validateInputOnChange: true,
      validateDebounce: 100,
      validate: {
        name: (_value: string, _values: unknown, _path: string, signal: AbortSignal) =>
          new Promise<string>((open) => gates.push({ signal, open })),
      },
    });

    const direct = form.validateField("name");
    form.setFieldValue("name", "a");
    expect(gates[0]?.signal.aborted).toBe(true);
    gates[0]?.open("late");

    await expect(direct).resolves.toMatchObject({ superseded: true });
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("an asynchronous validation on change clears the error of its field while it runs, and a direct validateField keeps it", () => {
    const form = mountForm({
      initialValues: { name: "" },
      initialErrors: { name: "old" },
      validateInputOnChange: true,
      validate: { name: () => new Promise<string>(() => {}) },
    });

    void form.validateField("name");
    flush();
    expect(form.errors).toStrictEqual({ name: "old" });

    form.setFieldValue("name", "a");
    flush();
    expect(form.errors).toStrictEqual({});
  });

  test("reset and a direct validateField drop a pending debounce", () => {
    vi.useFakeTimers();
    const rule = vi.fn(atLeastTwo("short"));
    const form = mountForm({
      initialValues: { name: "" },
      validateInputOnChange: true,
      validateDebounce: 100,
      validate: { name: rule },
    });

    form.setFieldValue("name", "a");
    form.reset();
    vi.advanceTimersByTime(200);
    expect(rule).not.toHaveBeenCalled();
    form.setFieldValue("name", "b");
    form.validateField("name");
    vi.advanceTimersByTime(200);
    expect(rule).toHaveBeenCalledTimes(1);
  });

  test("disposing the form clears its debounce timers", () => {
    vi.useFakeTimers();
    const rule = vi.fn(() => null);
    const made = createRoot((dispose) => ({
      dispose,
      form: createForm({
        initialValues: { name: "" },
        validateInputOnChange: true,
        validateDebounce: 100,
        validate: { name: rule },
      }),
    }));

    made.form.setFieldValue("name", "a");
    expect(vi.getTimerCount()).toBe(1);
    made.dispose();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(200);
    expect(rule).not.toHaveBeenCalled();
  });

  test("a change after the form is disposed starts no debounce timer", () => {
    vi.useFakeTimers();
    const rule = vi.fn(() => null);
    const made = createRoot((dispose) => ({
      dispose,
      form: createForm({
        initialValues: { name: "" },
        validateInputOnChange: true,
        validateDebounce: 100,
        validate: { name: rule },
      }),
    }));

    made.dispose();
    made.form.setFieldValue("name", "a");

    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(200);
    expect(rule).not.toHaveBeenCalled();
  });
});
