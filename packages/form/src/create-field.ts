import { getOwner, onCleanup } from "solid-js";
import { boundInput } from "#/src/internal-input.ts";
import { isThenable } from "#/src/internal-outcome.ts";
import { createStaged } from "#/src/internal-staged.ts";
import { isError } from "#/src/internal-status.ts";
import { idleTiming, type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";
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
  key: number;
  timing: Timing;
};

type FieldView<Value> = Pick<FieldState<Value>, "value" | "error" | "key"> & {
  validating: boolean;
};

function validatingIn(timing: Timing): boolean {
  return timing.form !== 0;
}

function viewOf<Value>(state: FieldState<Value>): FieldView<Value> {
  return {
    value: state.value,
    error: state.error,
    key: state.key,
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
 * `getValue()`, `isTouched()` and `isDirty()` are exact right after a write and rerun a reader in
 * a tracking scope after the next flush; `field.error`, `field.isValidating`, `field.key` and what
 * `getInputProps()` returns update at the next flush. `isDirty()` compares the value with
 * `initialValue` by identity. `validate()` always returns a promise of the error it leaves: a
 * validation that a newer one or `reset()` supersedes writes nothing, its signal aborts, and its
 * promise gives the error the newest validation leaves. `reset()` restores the initial value,
 * clears the error and touched state, and changes `key`. Each option but the `initial*` ones is
 * read when it is used; `mode` changes nothing. Disposing the field's owner aborts its validation.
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
      key: 0,
      timing: idleTiming(),
    },
    viewOf,
  );
  const state = staged.read;
  const run: { controller?: AbortController; newest?: Promise<FormError | null> } = {};
  const lifetime = { disposed: false };

  const stop = () => {
    run.controller?.abort();
    run.controller = undefined;
    run.newest = undefined;
  };

  const owner = getOwner();
  if (owner !== null) {
    onCleanup(() => {
      lifetime.disposed = true;
      stop();
    });
  }

  const advance = (event: TimingEvent, unseen = false): boolean => {
    if (lifetime.disposed) return false;
    const step = timingAfter(state().timing, event);
    const patch = { timing: step.timing };
    const seen = validatingIn(staged.published().timing) !== validatingIn(step.timing);
    if (unseen || !seen) staged.stage(patch);
    else staged.write(patch);
    return step.current;
  };

  const setError = (error: RuleResult) => {
    staged.write({ error: errorOf(error) });
  };

  const validate = (): Promise<FormError | null> => {
    if (lifetime.disposed) return Promise.resolve(state().error);
    const rule = options.validate ?? (() => null);
    run.controller?.abort();
    const controller = new AbortController();
    run.controller = controller;
    const outcome = runRule((_at, value, _path, signal) => rule(value as Value, signal), "", {
      values: state().value,
      resolve: options.resolveValidationError ?? messageOf,
      signal: controller.signal,
    });
    advance({ kind: "start" }, !isThenable(outcome));
    const ticket = state().timing.issued;
    const settle = (result: RuleResult): FormError | null | Promise<FormError | null> => {
      if (!advance({ kind: "settle", ticket })) return run.newest ?? state().error;
      run.controller = undefined;
      setError(result);
      return state().error;
    };
    const settled = isThenable(outcome)
      ? Promise.resolve(outcome).then(settle, (error: unknown) => {
          advance({ kind: "settle", ticket });
          throw error;
        })
      : Promise.resolve(settle(outcome));
    run.newest = settled;
    return settled;
  };

  const setValue = (value: Value) => {
    if (Object.is(state().value, value)) return;
    staged.write({ value });
    options.onValueChange?.(value);
    if ((options.clearErrorOnChange ?? true) && state().error !== null) setError(null);
    if (options.validateOnChange === true) void validate();
  };

  const setTouched = (touched: boolean) => {
    staged.write({ touched });
  };

  const reset = () => {
    const { value: previous, snapshot } = state();
    stop();
    staged.write({
      value: snapshot,
      error: null,
      touched: false,
      key: state().key + 1,
      timing: timingAfter(state().timing, { kind: "reset" }).timing,
    });
    if (!Object.is(previous, snapshot)) options.onValueChange?.(snapshot);
  };

  return {
    get error() {
      return staged.view().error;
    },
    get isValidating() {
      return staged.view().validating;
    },
    get key() {
      return staged.view().key;
    },
    getInputProps: (inputOptions) =>
      boundInput(
        {
          value: () => staged.view().value,
          error: () => staged.view().error,
          change: (value) => {
            setValue(value as Value);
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
