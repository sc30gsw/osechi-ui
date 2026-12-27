import { createEffect, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";
import {
  createField,
  type CreateFieldInput,
  type CreateFieldReturn,
  isNotEmpty,
} from "#/src/index.ts";
import { mount, settleMicrotasks, unmount } from "#/tests/support/harness.ts";

function mountField<Value, Type extends "input" | "checkbox" | "radio" = "input">(
  options: CreateFieldInput<Value, Type>,
) {
  return mount(() => createField(options));
}

function handlers(fields: Record<string, unknown>): Record<string, unknown> {
  return {
    ...fields,
    onChange: expect.any(Function),
    onInput: expect.any(Function),
    onBlur: expect.any(Function),
    onFocus: expect.any(Function),
    onFocusIn: expect.any(Function),
    onFocusOut: expect.any(Function),
  };
}

describe("value", () => {
  test("starts with the initial value", () => {
    expect(mountField({ initialValue: "test" }).getValue()).toBe("test");
  });

  test("setValue changes the value", () => {
    const field = mountField({ initialValue: "test" });
    field.setValue("new value");
    expect(field.getValue()).toBe("new value");
  });

  test("reset restores the initial value", () => {
    const field = mountField({ initialValue: "test" });
    field.setValue("new value");
    field.reset();
    expect(field.getValue()).toBe("test");
  });

  test("calls onValueChange with each new value, from setValue and from onChange", () => {
    const onValueChange = vi.fn();
    const field = mountField({ initialValue: "test", onValueChange });
    field.setValue("new value");
    expect(onValueChange).toHaveBeenLastCalledWith("new value");
    field.getInputProps().onChange("new value 2");
    expect(onValueChange).toHaveBeenLastCalledWith("new value 2");
    field.setValue("new value 2");
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  test("restores an initial value that is undefined", () => {
    const field = mountField<string | undefined>({ initialValue: undefined });
    field.setValue("typed");
    expect(field.isDirty()).toBe(true);
    field.reset();
    expect(field.getValue()).toBeUndefined();
    expect(field.isDirty()).toBe(false);
  });
});

describe("dirty", () => {
  test("is dirty once the value differs from the initial value", () => {
    const field = mountField({ initialValue: "test" });
    expect(field.isDirty()).toBe(false);
    field.getInputProps().onChange("new value");
    expect(field.isDirty()).toBe(true);
    field.getInputProps().onChange("test");
    expect(field.isDirty()).toBe(false);
  });

  test("reset makes it clean", () => {
    const field = mountField({ initialValue: "test" });
    field.getInputProps().onChange("new value");
    field.reset();
    expect(field.isDirty()).toBe(false);
  });

  test("reset runs no rule, also with validateOnChange", () => {
    const validate = vi.fn(() => "error");
    const field = mountField({ initialValue: "test", validateOnChange: true, validate });
    field.setValue("new value");
    field.reset();
    flush();
    expect(validate).toHaveBeenCalledTimes(1);
    expect(field.error).toBeNull();
  });

  test("compares by identity, so an equal copy of an object is dirty", () => {
    const initialValue = { a: 1 };
    const field = mountField({ initialValue });
    field.setValue({ a: 1 });
    expect(field.isDirty()).toBe(true);
    field.setValue(initialValue);
    expect(field.isDirty()).toBe(false);
  });
});

describe("error", () => {
  test("starts with the initial error", () => {
    expect(mountField({ initialValue: "test", initialError: "test-error" }).error).toBe(
      "test-error",
    );
    expect(mountField({ initialValue: "test" }).error).toBeNull();
  });

  test("setError changes the error after the next flush", () => {
    const field = mountField({ initialValue: "test", initialError: "test-error" });
    field.setError("new error");
    flush();
    expect(field.error).toBe("new error");
  });

  test("reset clears the error", () => {
    const field = mountField({ initialValue: "test", initialError: "test-error" });
    field.setError("new error");
    field.reset();
    flush();
    expect(field.error).toBeNull();
  });

  test("a rule that changes or resets its own field while it starts still resolves with an error", async () => {
    const trimmed = mountField({
      initialValue: "  ",
      validateOnChange: true,
      validate: async (value: string) => {
        if (value !== value.trim()) trimmed.setValue(value.trim());
        return value.trim() === "" ? "Required" : null;
      },
    });

    await expect(trimmed.validate()).resolves.toBe("Required");
    expect(trimmed.error).toBe("Required");

    const reset = mountField({
      initialValue: "",
      validate: async () => {
        reset.reset();
        return "Required";
      },
    });

    await expect(reset.validate()).resolves.toBeNull();
    expect(reset.error).toBeNull();
  });

  test("aborts the validation that a rule starts for its own field, on disposal", () => {
    const signals: AbortSignal[] = [];
    const field = mountField({
      initialValue: " x",
      validateOnChange: true,
      validate: (value: string, signal: AbortSignal) => {
        signals.push(signal);
        if (value !== value.trim()) field.setValue(value.trim());
        return new Promise<null>(() => {});
      },
    });

    void field.validate();
    unmount();

    expect(signals.map((signal) => signal.aborted)).toStrictEqual([true, true]);
  });

  test("a validation that throws while it starts leaves the one before it to resolve", async () => {
    const gates: (() => void)[] = [];
    const field = mountField({
      initialValue: "a",
      validate: (value: string) => {
        if (value === "boom") throw new Error("broken");
        return new Promise<null>((resolve) => gates.push(() => resolve(null)));
      },
      resolveValidationError: (error) => {
        throw error;
      },
    });

    const validating = field.validate();
    field.setValue("boom");
    await expect(field.validate()).rejects.toThrow("broken");
    for (const open of gates) open();

    await expect(validating).resolves.toBeNull();
  });

  test("rejects with the error of a rule that throws at once when resolveValidationError throws too", async () => {
    const field = mountField({
      initialValue: "",
      validate: () => {
        throw new Error("rule");
      },
      resolveValidationError: () => {
        throw new Error("resolver");
      },
    });

    const validating = field.validate();

    expect(validating).toBeInstanceOf(Promise);
    await expect(validating).rejects.toThrow("rule");
    flush();
    expect([field.error, field.isValidating]).toStrictEqual([null, false]);
  });

  test("gives a rejected validation to resolveValidationError", async () => {
    const field = mountField({
      initialValue: "test",
      validate: () => Promise.reject(new Error("test-error")),
      resolveValidationError: (error) =>
        Error.isError(error) ? `resolved ${error.message}` : null,
    });
    expect(await field.validate()).toBe("resolved test-error");
    flush();
    expect(field.error).toBe("resolved test-error");
  });

  test("gives a rejected or thrown validation its message when no resolver is given", async () => {
    const rejected = mountField({
      initialValue: "test",
      validate: () => Promise.reject(new Error("rejected")),
    });
    const thrown = mountField({
      initialValue: "test",
      validate: () => {
        throw new Error("thrown");
      },
    });
    expect(await rejected.validate()).toBe("rejected");
    expect(await thrown.validate()).toBe("thrown");
  });

  test("a change clears the error when clearErrorOnChange is not false", async () => {
    const field = mountField({
      initialValue: "test",
      validate: (value) => (value === "test" ? "error" : null),
    });
    await field.validate();
    flush();
    expect(field.error).toBe("error");
    field.setValue("new value");
    flush();
    expect(field.error).toBeNull();
  });

  test("a change keeps the error when clearErrorOnChange is false", async () => {
    const field = mountField({
      initialValue: "test",
      validate: (value) => (value === "test" ? "error" : null),
      clearErrorOnChange: false,
    });
    await field.validate();
    field.setValue("new value");
    flush();
    expect(field.error).toBe("error");
  });
});

describe("getInputProps", () => {
  test("gives the value, the error and the handlers", () => {
    const field = mountField({ initialValue: "test", initialError: "test-error" });
    expect({ ...field.getInputProps() }).toStrictEqual(
      handlers({ value: "test", error: "test-error" }),
    );
  });

  test("gives the value also when mode is uncontrolled", () => {
    const field = mountField({
      mode: "uncontrolled",
      initialValue: "test",
      initialError: "test-error",
    });
    expect({ ...field.getInputProps() }).toStrictEqual(
      handlers({ value: "test", error: "test-error" }),
    );
  });

  test("leaves the error and the focus handlers out when asked", () => {
    const field = mountField({ initialValue: "test", initialError: "test-error" });
    expect({ ...field.getInputProps({ withError: false, withFocus: false }) }).toStrictEqual({
      value: "test",
      onChange: expect.any(Function),
      onInput: expect.any(Function),
    });
  });

  test("onChange sets the value, and onFocus touches the field", () => {
    const field = mountField({ initialValue: "test" });
    field.getInputProps().onChange("new value");
    expect(field.getValue()).toBe("new value");
    expect(field.isTouched()).toBe(false);
    field.getInputProps().onFocus?.();
    expect(field.isTouched()).toBe(true);
  });

  test("a radio is checked when its value is the field's", () => {
    const field = mountField({ initialValue: "red", type: "radio", initialError: "test-error" });
    expect({ ...field.getInputProps({ value: "red" }) }).toStrictEqual(
      handlers({ checked: true, value: "red", error: "test-error" }),
    );
    expect({ ...field.getInputProps({ value: "blue" }) }).toStrictEqual(
      handlers({ checked: false, value: "blue", error: "test-error" }),
    );
  });

  test("a radio is checked also when mode is uncontrolled", () => {
    const field = mountField({ mode: "uncontrolled", initialValue: "red", type: "radio" });
    expect({ ...field.getInputProps({ value: "red" }) }).toStrictEqual(
      handlers({ checked: true, value: "red", error: null }),
    );
  });

  test("a checkbox is checked by the field's value", () => {
    const field = mountField({ initialValue: false, type: "checkbox", initialError: "test-error" });
    expect({ ...field.getInputProps() }).toStrictEqual(
      handlers({ checked: false, error: "test-error" }),
    );
    expect({
      ...mountField({ mode: "uncontrolled", initialValue: true, type: "checkbox" }).getInputProps(),
    }).toStrictEqual(handlers({ checked: true, error: null }));
  });

  test("a second change to the same value writes nothing and calls nothing", () => {
    const onValueChange = vi.fn();
    const field = mountField({ initialValue: "a", onValueChange });
    const props = field.getInputProps();
    props.onChange("b");
    props.onInput("b");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  test("the value and the error it gives follow the field after the next flush", () => {
    const field = mountField({ initialValue: "a" });
    const props = field.getInputProps();
    field.setValue("b");
    field.setError("wrong");
    flush();
    expect([props.value, props.error]).toStrictEqual(["b", "wrong"]);
  });
});

describe("touched", () => {
  test("starts with the initial touched state", () => {
    expect(mountField({ initialValue: "test", initialTouched: true }).isTouched()).toBe(true);
  });

  test("resetTouched and reset make it untouched", () => {
    const field = mountField({ initialValue: "test", initialTouched: true });
    field.resetTouched();
    expect(field.isTouched()).toBe(false);
    field.getInputProps().onFocus?.();
    field.reset();
    expect(field.isTouched()).toBe(false);
  });
});

describe("validate", () => {
  test("validates synchronously", async () => {
    const field = mountField({
      initialValue: "test",
      validate: (value) => (value === "test" ? "error" : null),
    });
    expect(await field.validate()).toBe("error");
    flush();
    expect(field.error).toBe("error");
    field.setValue("new value");
    expect(await field.validate()).toBeNull();
    flush();
    expect(field.error).toBeNull();
  });

  test("validates asynchronously, isValidating while it runs", async () => {
    vi.useFakeTimers();
    try {
      const field = mountField({
        initialValue: "test",
        validate: (value) =>
          new Promise<string | null>((resolve) => {
            setTimeout(() => {
              resolve(value === "test" ? "error" : null);
            }, 1000);
          }),
      });
      const running = field.validate();
      flush();
      expect(field.isValidating).toBe(true);
      vi.advanceTimersByTime(1000);
      expect(await running).toBe("error");
      flush();
      expect([field.isValidating, field.error]).toStrictEqual([false, "error"]);
      field.setValue("new value");
      const again = field.validate();
      vi.advanceTimersByTime(1000);
      expect(await again).toBeNull();
      flush();
      expect(field.error).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("works with the validators", async () => {
    const field = mountField({ initialValue: "", validate: isNotEmpty("test error") });
    expect(await field.validate()).toBe("test error");
    field.setValue("test");
    expect(await field.validate()).toBeNull();
  });

  test("validates on each change when validateOnChange is true", () => {
    const field = mountField({
      initialValue: "test",
      validateOnChange: true,
      validate: (value) => (value === "test" ? "error" : null),
    });
    field.getInputProps().onChange("new value");
    flush();
    expect(field.error).toBeNull();
    field.getInputProps().onChange("test");
    flush();
    expect(field.error).toBe("error");
  });

  test("validates on blur when validateOnBlur is true", () => {
    const field = mountField({
      initialValue: "test",
      validateOnBlur: true,
      validate: (value) => (value === "test" ? "error" : null),
    });
    field.getInputProps().onBlur?.();
    flush();
    expect(field.error).toBe("error");
    field.getInputProps().onChange("new value");
    field.getInputProps().onBlur?.();
    flush();
    expect(field.error).toBeNull();
  });

  test.each(["manual", "change", "blur"])(
    "reads the rule when it runs, for a %s validation",
    async (trigger) => {
      const options: CreateFieldInput<string> = {
        initialValue: "test",
        validate: () => "old rule",
        validateOnChange: trigger === "change",
        validateOnBlur: trigger === "blur",
      };
      const field = mountField(options);
      options.validate = () => "new rule";
      if (trigger === "manual") await field.validate();
      else if (trigger === "change") field.getInputProps().onChange("updated");
      else field.getInputProps().onBlur?.();
      flush();
      expect(field.error).toBe("new rule");
    },
  );

  test("reads resolveValidationError when a validation rejects", async () => {
    const options: CreateFieldInput<string> = {
      initialValue: "test",
      validate: () => Promise.reject(new Error("invalid")),
      resolveValidationError: () => "old",
    };
    const field = mountField(options);
    options.resolveValidationError = (error) => `new: ${Error.isError(error) ? error.message : ""}`;
    expect(await field.validate()).toBe("new: invalid");
  });

  test.each([false, true])("reads validateOnChange when the value changes, from %s", (initial) => {
    const validate = vi.fn(() => null);
    const options: CreateFieldInput<string> = {
      initialValue: "test",
      validate,
      validateOnChange: initial,
    };
    const field = mountField(options);
    options.validateOnChange = !initial;
    field.getInputProps().onChange("updated");
    expect(validate).toHaveBeenCalledTimes(initial ? 0 : 1);
  });

  test("a newer validation supersedes an older one: the older writes nothing, is aborted and gives the newer's error", async () => {
    const calls: { resolve: (error: string | null) => void; signal: AbortSignal }[] = [];
    const field = mountField({
      initialValue: "a",
      validate: (_value, signal) =>
        new Promise<string | null>((resolve) => {
          calls.push({ resolve, signal });
        }),
    });
    const first = field.validate();
    const second = field.validate();
    expect(calls[0]?.signal.aborted).toBe(true);
    calls[1]?.resolve("newer");
    calls[0]?.resolve("older");
    expect(await first).toBe("newer");
    expect(await second).toBe("newer");
    flush();
    expect([field.error, field.isValidating]).toStrictEqual(["newer", false]);
  });

  test("reset supersedes a validation in flight, which then writes nothing", async () => {
    const calls: ((error: string | null) => void)[] = [];
    const field = mountField({
      initialValue: "a",
      validate: () =>
        new Promise<string | null>((resolve) => {
          calls.push(resolve);
        }),
    });
    const running = field.validate();
    field.reset();
    calls[0]?.("late");
    expect(await running).toBeNull();
    flush();
    expect([field.error, field.isValidating]).toStrictEqual([null, false]);
  });

  test("a new value supersedes a validation in flight, which then writes nothing", async () => {
    const { promise, resolve } = Promise.withResolvers<string | null>();
    const signals: AbortSignal[] = [];
    const field = mountField({
      initialValue: "a",
      validate: (_value, signal) => {
        signals.push(signal);
        return promise;
      },
    });
    const validating = field.validate();
    flush();
    expect(field.isValidating).toBe(true);
    field.setValue("b");
    flush();
    expect(field.isValidating).toBe(false);
    expect(signals.map(({ aborted }) => aborted)).toStrictEqual([true]);
    resolve("bad");
    expect(await validating).toBeNull();
    flush();
    expect(field.error).toBeNull();
  });

  test("a validation that settles after the owner is disposed writes nothing", async () => {
    const calls: ((error: string | null) => void)[] = [];
    const field = mountField({
      initialValue: "a",
      validate: () =>
        new Promise<string | null>((resolve) => {
          calls.push(resolve);
        }),
    });
    const running = field.validate();
    unmount();
    calls[0]?.("late");
    expect(await running).toBeNull();
  });
});

describe("key", () => {
  test("changes on reset only", () => {
    const field = mountField({ initialValue: "a" });
    const first = field.key;
    field.setValue("b");
    flush();
    expect(field.key).toBe(first);
    field.reset();
    flush();
    expect(field.key).not.toBe(first);
  });
});

describe("readers", () => {
  test("getValue, isTouched and isDirty rerun a reader after the next flush", () => {
    const field = mountField({ initialValue: "a" });
    const seen: [string, boolean, boolean][] = [];
    mount(() => {
      createEffect(
        () => [field.getValue(), field.isTouched(), field.isDirty()] as [string, boolean, boolean],
        (read) => {
          seen.push(read);
        },
      );
    });
    field.getInputProps().onFocus?.();
    field.setValue("b");
    flush();
    expect(seen).toStrictEqual([
      ["a", false, false],
      ["b", true, true],
    ]);
  });

  test.each([
    ["getValue", (field: CreateFieldReturn<string>) => field.getValue(), ["a", "b"]],
    ["isTouched", (field: CreateFieldReturn<string>) => field.isTouched(), [false, true]],
    ["isDirty", (field: CreateFieldReturn<string>) => field.isDirty(), [false, true]],
  ] as const)("%s alone reruns its reader after the next flush", (_name, read, expected) => {
    const seen: unknown[] = [];
    const field = mount(() => {
      const created = createField({ initialValue: "a" });
      createEffect(
        () => read(created),
        (value) => {
          seen.push(value);
        },
      );
      return created;
    });
    field.getInputProps().onFocus?.();
    field.setValue("b");
    flush();
    expect(seen).toStrictEqual(expected);
  });

  test("getValue and isDirty read the newest value at once, before the flush", () => {
    const field = mountField({ initialValue: "a" });
    field.setValue("b");
    expect([field.getValue(), field.isDirty()]).toStrictEqual(["b", true]);
  });
});

describe("validate at the edges", () => {
  test("gives no error with no rule, and clears the one there", async () => {
    const field = mountField({ initialValue: "a", initialError: "wrong" });

    expect(await field.validate()).toBeNull();
    flush();
    expect(field.error).toBeNull();
  });

  test("raises no diagnostic for a field created with no owner", async () => {
    const field = createField({ initialValue: "a", validate: () => "wrong" });

    expect(await field.validate()).toBe("wrong");
  });

  test("waits for the newest validation when an older one settles first", async () => {
    const answers: PromiseWithResolvers<string>[] = [];
    const field = mountField({
      initialValue: "a",
      validate: () => {
        const answer = Promise.withResolvers<string>();
        answers.push(answer);
        return answer.promise;
      },
    });
    const first = field.validate();
    const second = field.validate();

    answers[0]?.resolve("older");
    await settleMicrotasks();
    answers[1]?.resolve("newer");

    expect(await Promise.all([first, second])).toStrictEqual(["newer", "newer"]);
  });

  test("gives the inner validation's error when an asynchronous rule validates the field again", async () => {
    const rule = vi.fn(async (): Promise<string> => "inner");
    rule.mockImplementationOnce(async () => {
      void field.validate();
      return "outer";
    });
    const field: CreateFieldReturn<string> = mountField({ initialValue: "a", validate: rule });

    expect(await field.validate()).toBe("inner");
  });

  test("reruns no reader for a synchronous validation that changes no error", async () => {
    const field = mountField({ initialValue: "a", validate: () => null });
    const read = vi.fn(() => field.isDirty());
    mount(() => {
      createEffect(read, () => undefined);
    });

    await field.validate();
    flush();

    expect(read).toHaveBeenCalledTimes(1);
  });

  test("runs no rule once the owner is disposed, and gives the error the field has", async () => {
    const rule = vi.fn(() => "ran");
    const field = mountField({ initialValue: "a", initialError: "kept", validate: rule });

    unmount();

    expect(await field.validate()).toBe("kept");
    expect(rule).not.toHaveBeenCalled();
  });

  test.each([
    ["resets the field", (field: CreateFieldReturn<string>) => field.reset(), null],
    ["changes the value", (field: CreateFieldReturn<string>) => field.setValue("b"), null],
  ] as const)("writes nothing when its rule %s while it runs", async (_name, change, expected) => {
    const field: CreateFieldReturn<string> = mountField({
      initialValue: "a",
      validate: () => {
        change(field);
        return "stale";
      },
    });

    expect(await field.validate()).toBe(expected);
    flush();
    expect(field.error).toBeNull();
  });

  test("a radio with no value of its own is checked while the field has none", () => {
    const field = mountField<string | undefined, "radio">({
      initialValue: undefined,
      type: "radio",
    });

    const props = field.getInputProps();

    expect([props.value, props.checked]).toStrictEqual([undefined, true]);
  });
});
