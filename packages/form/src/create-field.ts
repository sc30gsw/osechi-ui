import { getOwner, onCleanup } from "solid-js";
import { createFieldWrites } from "#/src/internal-form-field.ts";
import { boundInput, plainOf } from "#/src/internal-input.ts";
import { createRuns } from "#/src/internal-runs.ts";
import { createStaged } from "#/src/internal-staged.ts";
import { isError } from "#/src/internal-status.ts";
import { idleTiming, type Timing, timingAfter } from "#/src/internal-timing.ts";
import { messageOf, runRule } from "#/src/internal-validate.ts";
import {
  type CreateFieldInput,
  type CreateFieldReturn,
  type FieldInputProps,
  type FormError,
  type GetInputPropsType,
  type RuleResult,
} from "#/src/types.ts";

type FieldState<Value> = {
  value: Value;
  snapshot: Value;
  error: FormError | null;
  touched: boolean;
  timing: Timing;
};

type FieldView<Value> = Pick<FieldState<Value>, "value" | "error"> & {
  validating: boolean;
};

function validatingIn(timing: Timing): boolean {
  return timing.form !== 0;
}

function viewOf<Value>(state: FieldState<Value>): FieldView<Value> {
  return {
    value: state.value,
    error: state.error,
    validating: validatingIn(state.timing),
  };
}

function errorOf(result: RuleResult): FormError | null {
  return isError(result) ? result : null;
}

/**
 * One field with no form: its value, error, touched and dirty state, validation, synchronous or
 * asynchronous, on change and on blur, and the props an input binds to.
 *
 * `getValue()`, `isTouched()` and `isDirty()` are exact right after a write and rerun a reader in a
 * tracking scope after the next flush; `field.error`, `field.isValidating` and what
 * `getInputProps()` returns update at the next flush. `isDirty()` compares the value with
 * `initialValue` by identity. `validate()` always returns a promise of the error it leaves: a
 * validation that a newer one, a new value or `reset()` supersedes writes nothing, its signal
 * aborts, and its promise gives the error the newest validation leaves. When the rule and
 * `resolveValidationError` both throw at once, it rejects with the rule's error. `reset()`
 * restores the initial value and clears the error and touched state. Each option
 * but the `initial*` ones is read when it is used; `mode` changes nothing. Disposing the field's
 * owner aborts its validation.
 *
 * ```tsx
 * const field = createField({ initialValue: "", validate: isNotEmpty("Required") });
 * <input {...field.getInputProps()} />;
 * ```
 */
export function createField<Value, Type extends GetInputPropsType = "input">(
  options: CreateFieldInput<Value, Type>,
): CreateFieldReturn<Value, Type> {
  const staged = createStaged<FieldState<Value>, FieldView<Value>>(
    {
      value: options.initialValue,
      snapshot: options.initialValue,
      error: errorOf(options.initialError),
      touched: options.initialTouched ?? false,
      timing: idleTiming(),
    },
    viewOf,
  );
  const state = staged.read;
  const runs = createRuns(staged, (shown, next) => validatingIn(shown) === validatingIn(next));
  const run: { newest?: Promise<FormError | null>; asked: number } = { asked: 0 };

  const forget = () => {
    run.newest = undefined;
    run.asked += 1;
  };

  const supersede = (patch: Partial<FieldState<Value>>) => {
    runs.stop();
    forget();
    staged.write({
      ...patch,
      timing: timingAfter(state().timing, { kind: "reset" }).timing,
    });
  };

  const owner = getOwner();
  if (owner !== null) {
    onCleanup(forget);
  }

  const setError = (error: RuleResult) => {
    staged.write({ error: errorOf(error) });
  };

  const validate = (): Promise<FormError | null> => {
    if (runs.disposed()) return Promise.resolve(state().error);
    let asked = 0;
    let started = false;
    const thrown: { error?: unknown } = {};
    const settled = new Promise<FormError | null>((resolve, reject) => {
      try {
        resolve(
          runs.run<RuleResult, FormError | null | Promise<FormError | null>>({
            scope: undefined,
            start: (signal) => {
              forget();
              asked = run.asked;
              const resolver = options.resolveValidationError ?? messageOf;
              return runRule(
                (_at, value, _path, signal) => options.validate?.(value as Value, signal),
                "",
                {
                  values: state().value,
                  resolve: (error) => {
                    thrown.error = error;
                    return resolver(error);
                  },
                  signal,
                },
              );
            },
            current: (result) => {
              setError(result);
              return state().error;
            },
            superseded: () => run.newest ?? state().error,
          }),
        );
        started = true;
      } finally {
        if (!started && "error" in thrown) reject(thrown.error);
      }
    });
    if (started && run.asked === asked) run.newest = settled;
    return settled;
  };

  const writes = createFieldWrites(
    () => plainOf(staged.view().value),
    () => state().value,
  );

  const change = (value: Value) => {
    if (Object.is(state().value, value)) return;
    supersede({ value });
    options.onValueChange?.(value);
    if (options.clearErrorOnChange ?? true) setError(null);
    if (options.validateOnChange === true) void validate();
  };

  const setValue = (value: Value) => {
    change(value);
    writes.tell();
  };

  const setTouched = (touched: boolean) => {
    staged.write({ touched });
  };

  const reset = () => {
    const { value: previous, snapshot } = state();
    supersede({ value: snapshot, error: null, touched: false });
    if (!Object.is(previous, snapshot)) options.onValueChange?.(snapshot);
    writes.tell();
  };

  return {
    get error() {
      return staged.view().error;
    },
    get isValidating() {
      return staged.view().validating;
    },
    getInputProps: (inputOptions) =>
      boundInput(
        {
          field: writes.field(""),
          error: () => staged.view().error,
          change: (value) => {
            change(value as Value);
          },
          focus: () => {
            setTouched(true);
          },
          blur: () => {
            if (options.validateOnBlur === true) void validate();
          },
        },
        {
          type: options.type ?? "input",
          withError: inputOptions?.withError ?? true,
          withFocus: inputOptions?.withFocus ?? true,
          options: inputOptions,
        },
      ) as unknown as FieldInputProps<Value, Type>,
    getValue: () => {
      staged.track();
      return state().value;
    },
    setValue,
    reset,
    validate,
    setError,
    isTouched: () => {
      staged.track();
      return state().touched;
    },
    isDirty: () => {
      staged.track();
      return !Object.is(state().value, state().snapshot);
    },
    resetTouched: () => {
      setTouched(false);
    },
  };
}
