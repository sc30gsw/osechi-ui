import { changedValue } from "#/src/internal-input.ts";
import {
  changeListAt,
  type ListOperation,
  moveListKeys,
  slotsAfter,
} from "#/src/internal-lists.ts";
import { getPath, hasPath, setPath, splitPath } from "#/src/internal-paths.ts";
import { createStaged } from "#/src/internal-staged.ts";
import { filterErrors, getStatus, isError, updatedDirty } from "#/src/internal-status.ts";
import { validateFieldValue, validateValues } from "#/src/internal-validate.ts";
import { isDeepEqual } from "#/src/internal-values.ts";
import { createWatchers } from "#/src/internal-watch.ts";
import {
  type CreateFormInput,
  type CreateFormOptions,
  type CreateFormReturn,
  type FormErrors,
  type FormFieldSubscriber,
  type FormFieldValidationResult,
  type FormValidateInput,
  type FormPathValue,
  type FormValidationResult,
  type FormStatus,
  type GetInputPropsOptions,
  type InputProps,
  type RuleResult,
  type SyncFormRulesRecord,
} from "#/src/types.ts";

type FormState<Values> = {
  values: Values;
  snapshot: Values;
  errors: FormErrors;
  touched: FormStatus;
  dirty: FormStatus;
  initialized: boolean;
  formKey: number;
};

type FormView<Values> = Pick<FormState<Values>, "values" | "errors" | "initialized" | "formKey">;

function viewOf<Values>(state: FormState<Values>): FormView<Values> {
  return {
    values: state.values,
    errors: state.errors,
    initialized: state.initialized,
    formKey: state.formKey,
  };
}

function withoutKey<Value>(record: Readonly<Record<string, Value>>, key: string) {
  return Object.fromEntries(Object.entries(record).filter(([own]) => own !== key));
}

function mergedProps(props: InputProps, extra: object | undefined | void): InputProps {
  return extra ? Object.defineProperties(props, Object.getOwnPropertyDescriptors(extra)) : props;
}

/**
 * Form state for Solid: values, errors, touched and dirty state, list operations, watchers,
 * synchronous validation and the props an input binds to.
 *
 * Every command decides on the state staged by the commands before it in the same tick, so
 * `getValues()`, `isDirty()` and `isTouched()` are exact right after a write. `form.values`,
 * `form.errors` and `form.initialized` are stores and getters that update at the next flush; read
 * them through `form.` in a tracking scope, as destructuring freezes them. `getInputProps().value`,
 * `.checked` and `.error` and the accessor `watchValue()` returns read the same stores, so they too
 * show a write after the next flush. Each option but the
 * `initial*` ones is read when it is used. `mode` and `forceUpdate` are accepted and change
 * nothing: an input bound with `getInputProps` always gets a live `value` or `checked`, and
 * `form.key(path)` changes only on `reset` and `initialize`.
 *
 * ```tsx
 * const form = createForm({ initialValues: { email: "" }, validate: { email: isEmail("Invalid email") } });
 * <input {...form.getInputProps("email")} />;
 * ```
 */
export function createForm<
  Values extends object,
  TransformedValues = Values,
  Rules extends FormValidateInput<Values> = SyncFormRulesRecord<Values>,
>(
  options: CreateFormInput<Values, TransformedValues, Rules> & { validate: Rules },
): CreateFormReturn<Values, TransformedValues, Rules>;
export function createForm<
  Values extends object = Record<string, unknown>,
  TransformedValues = Values,
>(
  options?: CreateFormInput<Values, TransformedValues, SyncFormRulesRecord<Values>>,
): CreateFormReturn<Values, TransformedValues, SyncFormRulesRecord<Values>>;
export function createForm<Values extends object, TransformedValues>(
  options?: CreateFormOptions<Values, Values | TransformedValues, FormValidateInput<Values>>,
): CreateFormReturn<Values, Values | TransformedValues> {
  const staged = createStaged<FormState<Values>, FormView<Values>>(
    {
      values: options?.initialValues ?? ({} as Values),
      snapshot: options?.initialValues ?? ({} as Values),
      errors: filterErrors(options?.initialErrors),
      touched: options?.initialTouched ?? {},
      dirty: options?.initialDirty ?? {},
      initialized: false,
      formKey: 0,
    },
    viewOf,
  );
  const state = staged.read;
  const clearsErrorOnChange = () => options?.clearInputErrorOnChange ?? true;

  const isTouched = (path?: string) => getStatus(state().touched, path);
  const isDirty = (path?: string) => {
    const { values, snapshot, dirty } = state();
    if (path === undefined) {
      return Object.keys(dirty).length > 0 ? getStatus(dirty) : !isDeepEqual(values, snapshot);
    }
    const overridden = getPath(path, dirty);
    if (typeof overridden === "boolean") return overridden;
    return !isDeepEqual(getPath(path, values), getPath(path, snapshot));
  };
  const watchers = createWatchers(
    { touched: (path) => isTouched(path), dirty: (path) => isDirty(path) },
    () => options?.cascadeUpdates === true,
  );

  const valuesChanged = (previous: Values) => {
    options?.onValuesChange?.(state().values, previous);
  };

  const setFieldError = (path: string, error: RuleResult) => {
    const { errors } = state();
    if (!isError(error)) {
      if (errors[path] !== undefined) staged.write({ errors: withoutKey(errors, path) });
    } else if (errors[path] !== error) {
      staged.write({ errors: { ...errors, [path]: error } });
    }
  };
  const setFieldTouched = (path: string, touched: boolean) => {
    const current = state().touched;
    if (getStatus(current, path) !== touched) {
      staged.write({ touched: { ...current, [path]: touched } });
    }
  };

  const writeField = (path: string, value: unknown, clear: boolean) => {
    const previous = state().values;
    const current = getPath(path, previous);
    const next =
      typeof value === "function" ? (value as (current: unknown) => unknown)(current) : value;
    const values = setPath(path, next, previous);
    staged.write({
      values,
      dirty: updatedDirty(state().dirty, path, values, state().snapshot, clear),
    });
    if (values === previous) return;
    valuesChanged(previous);
    watchers.notifyField(path, previous, values);
  };

  const setFieldValue = (path: string, value: unknown) => {
    if ((options?.touchTrigger ?? "change") === "change") setFieldTouched(path, true);
    if (clearsErrorOnChange()) setFieldError(path, null);
    writeField(path, value, false);
  };

  const replaceValues = (values: Values, previous: Values) => {
    if (clearsErrorOnChange()) staged.write({ errors: {} });
    watchers.notifyChanged(previous, values);
  };

  const setValues: CreateFormReturn<Values, Values | TransformedValues>["setValues"] = (update) => {
    const previous = state().values;
    const resolved = typeof update === "function" ? update(previous) : update;
    const values = { ...previous, ...resolved };
    const dirty = Object.keys(resolved).reduce(
      (current, key) => updatedDirty(current, key, values, state().snapshot),
      state().dirty,
    );
    staged.write({ values, dirty });
    valuesChanged(previous);
    replaceValues(values, previous);
  };

  const initialize = (values: Values) => {
    const previous = state().values;
    if (!state().initialized) {
      staged.write({
        initialized: true,
        values: { ...previous, ...values },
        snapshot: values,
        formKey: state().formKey + 1,
      });
      valuesChanged(previous);
    }
    replaceValues(state().values, previous);
  };

  const reset = () => {
    const previous = state().values;
    const { snapshot } = state();
    staged.write({
      values: snapshot,
      errors: {},
      dirty: {},
      touched: {},
      formKey: state().formKey + 1,
    });
    valuesChanged(previous);
    watchers.notifyChanged(previous, snapshot);
  };

  const resetField = (path: string) => {
    const { values, snapshot, dirty } = state();
    if (!hasPath(path, snapshot)) {
      staged.write({ dirty: updatedDirty(dirty, path, values, snapshot, true) });
      return;
    }
    const value = getPath(path, snapshot);
    writeField(path, () => value, true);
  };

  const setErrors: CreateFormReturn<Values, Values | TransformedValues>["setErrors"] = (update) => {
    const current = state().errors;
    const next = typeof update === "function" ? update(current) : update;
    if (next !== current) staged.write({ errors: filterErrors(next) });
  };

  const changeList = (path: string, operation: ListOperation) => {
    const previous = state().values;
    const values = changeListAt(path, operation, previous);
    if (values === previous) return;
    const list = getPath(path, previous);
    const length = Array.isArray(list) ? list.length : 0;
    const { errors, touched, dirty, snapshot } = state();
    staged.write(
      {
        values,
        errors: moveListKeys(path, operation, errors, length),
        touched: moveListKeys(path, operation, touched, length),
        dirty: updatedDirty(dirty, path, values, snapshot),
      },
      { at: ["values", ...(splitPath(path) ?? [])], slots: slotsAfter(operation, length) },
    );
    valuesChanged(previous);
    watchers.notifyChanged(previous, values);
  };

  const validationOf = () =>
    validateValues(
      options?.validate,
      state().values,
      options?.resolveValidationError,
    ) as FormValidationResult;
  const fieldValidationOf = (path: string) =>
    validateFieldValue(
      path,
      options?.validate,
      state().values,
      options?.resolveValidationError,
    ) as FormFieldValidationResult;

  const validate = () => {
    const result = validationOf();
    setErrors(result.errors);
    return result;
  };

  const validateField = (path: string) => {
    const result = fieldValidationOf(path);
    setFieldError(path, result.error);
    return result;
  };

  const isValid = (path?: string) => {
    staged.track();
    return path === undefined ? !validationOf().hasErrors : !fieldValidationOf(path).hasError;
  };

  const valueAt = (path: string) => getPath(path, staged.view().values);

  const getInputProps = (path: string, inputOptions?: GetInputPropsOptions): InputProps => {
    const type = inputOptions?.type ?? "input";
    const withError = inputOptions?.withError ?? true;
    const withFocus = inputOptions?.withFocus ?? type !== "radio";
    const option =
      type === "radio" && inputOptions !== undefined && Object.hasOwn(inputOptions, "value")
        ? { value: inputOptions.value }
        : undefined;
    const onChange = (next: unknown) => {
      const changed = changedValue(next, option);
      if (changed) setFieldValue(path, changed.value);
    };
    const name = options?.name;
    const props: InputProps = {
      onChange,
      onInput: onChange,
      "data-path": name === undefined || name === "" ? path : `${name}-${path}`,
    };
    if (withError) {
      Object.defineProperty(props, "error", {
        enumerable: true,
        configurable: true,
        get: () => staged.view().errors[path],
      });
    }
    if (type === "radio") {
      props.value = inputOptions?.value;
    }
    Object.defineProperty(props, type === "input" ? "value" : "checked", {
      enumerable: true,
      configurable: true,
      get: () => (type === "radio" ? valueAt(path) === inputOptions?.value : valueAt(path)),
    });
    if (withFocus) {
      props.onFocus = () => {
        setFieldTouched(path, true);
      };
    }
    return mergedProps(
      props,
      options?.enhanceGetInputProps?.({
        inputProps: props,
        field: path,
        options: { ...inputOptions, type, withError, withFocus },
        form,
      }),
    );
  };

  const form: CreateFormReturn<Values, Values | TransformedValues> = {
    get values() {
      return staged.view().values;
    },
    get errors() {
      return staged.view().errors;
    },
    get initialized() {
      return staged.view().initialized;
    },
    getValues: () => state().values,
    getInitialValues: () => state().snapshot,
    setInitialValues: (values) => {
      staged.write({ snapshot: values });
    },
    setValues,
    setFieldValue: (path, value) => {
      setFieldValue(path, value);
    },
    initialize,
    reset,
    resetField,
    getTransformedValues: (values) => {
      const input = values ?? state().values;
      return options?.transformValues ? options.transformValues(input) : input;
    },
    setErrors,
    setFieldError,
    clearFieldError: (path) => {
      setFieldError(path, null);
    },
    clearErrors: () => {
      staged.write({ errors: {} });
    },
    isTouched: (path) => {
      staged.track();
      return isTouched(path);
    },
    isDirty: (path) => {
      staged.track();
      return isDirty(path);
    },
    setTouched: (update) => {
      const current = state().touched;
      staged.write({ touched: typeof update === "function" ? update(current) : update });
    },
    setDirty: (update) => {
      const current = state().dirty;
      staged.write({ dirty: typeof update === "function" ? update(current) : update });
    },
    resetTouched: () => {
      staged.write({ touched: {} });
    },
    resetDirty: (values) => {
      const current = state().values;
      staged.write({ snapshot: values ? { ...current, ...values } : current, dirty: {} });
    },
    getTouched: () => state().touched,
    getDirty: () => state().dirty,
    insertListItem: (path, item, index) => {
      changeList(path, { kind: "insert", item, index });
    },
    removeListItem: (path, index) => {
      changeList(path, { kind: "remove", index });
    },
    reorderListItem: (path, payload) => {
      changeList(path, { kind: "reorder", ...payload });
    },
    replaceListItem: (path, index, item) => {
      changeList(path, { kind: "replace", index, item });
    },
    validate,
    validateField,
    isValid,
    getInputProps: (path, inputOptions) =>
      getInputProps(path, inputOptions) as InputProps<FormPathValue<Values, typeof path>>,
    key: (path) => `${staged.view().formKey}-${path}`,
    watch: (path, subscriber) => {
      watchers.add(path, subscriber as FormFieldSubscriber<unknown>);
    },
    watchValue: (path) => () => valueAt(path) as never,
  };
  return form;
}
