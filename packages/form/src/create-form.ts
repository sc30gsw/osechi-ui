import { createEffect, getOwner, onCleanup } from "solid-js";
import { checkFormName, listenForActions } from "#/src/internal-actions.ts";
import { boundInput } from "#/src/internal-input.ts";
import {
  changeListAt,
  type ListOperation,
  moveListKeys,
  slotsAfter,
} from "#/src/internal-lists.ts";
import { getPath, hasPath, setPath, splitPath } from "#/src/internal-paths.ts";
import { createStaged } from "#/src/internal-staged.ts";
import { filterErrors, getStatus, isError, updatedDirty } from "#/src/internal-status.ts";
import { isThenable, thenOrNow } from "#/src/internal-outcome.ts";
import {
  focusFirstOf,
  formOf,
  submitNatively,
  submitterOf,
  wouldSubmit,
} from "#/src/internal-submit.ts";
import { idleTiming, type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";
import {
  shouldValidateOnChange,
  validateFieldValue,
  validateValues,
} from "#/src/internal-validate.ts";
import { isDeepEqual } from "#/src/internal-values.ts";
import { createWatchers } from "#/src/internal-watch.ts";
import {
  type CreateFormInput,
  type CreateFormOptions,
  type CreateFormReturn,
  type FormErrors,
  type FormFieldSubscriber,
  type FormFieldValidationResult,
  type FormMembers,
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
  timing: Timing;
};

type FormView<Values> = Pick<FormState<Values>, "values" | "errors" | "initialized" | "formKey"> & {
  validating: boolean;
  submitting: boolean;
};

type Scope = string | undefined;

function validatingAt(timing: Timing, path?: string): boolean {
  return path === undefined ? timing.form !== 0 || timing.fields.size > 0 : timing.fields.has(path);
}

function seesSame(shown: Timing, next: Timing): boolean {
  return (
    validatingAt(shown) === validatingAt(next) &&
    shown.submitting === next.submitting &&
    shown.fields.size === next.fields.size &&
    Array.from(next.fields.keys()).every((path) => shown.fields.has(path))
  );
}

function viewOf<Values>(state: FormState<Values>): FormView<Values> {
  return {
    values: state.values,
    errors: state.errors,
    initialized: state.initialized,
    formKey: state.formKey,
    validating: validatingAt(state.timing),
    submitting: state.timing.submitting,
  };
}

const supersededForm: FormValidationResult = Object.freeze({
  hasErrors: false,
  errors: {},
  superseded: true,
});

const supersededField: FormFieldValidationResult = Object.freeze({
  hasError: false,
  error: null,
  superseded: true,
});

function withoutKey<Value>(record: Readonly<Record<string, Value>>, key: string) {
  return Object.fromEntries(Object.entries(record).filter(([own]) => own !== key));
}

const following = 4;

function inDocumentOrder(left: Node, right: Node): number {
  return left.compareDocumentPosition(right) & following ? -1 : 1;
}

function mergedProps(props: InputProps, extra: object | undefined | void): InputProps {
  return extra ? Object.defineProperties(props, Object.getOwnPropertyDescriptors(extra)) : props;
}

/**
 * Form state for Solid: values, errors, touched and dirty state, list operations, watchers,
 * validation, synchronous or asynchronous, on change, on blur and debounced, submit and reset
 * handlers, and the props an input binds to.
 *
 * Every command decides on the state staged by the commands before it in the same tick, so
 * `getValues()`, `isDirty()`, `isTouched()` and `isValidating()` are exact right after a write.
 * `form.values`, `form.errors`, `form.initialized`, `form.validating` and `form.submitting` are
 * stores and getters that update at the next flush. Read them through `form.` in a tracking
 * scope, as destructuring freezes them. `getInputProps().value`, `.checked` and `.error` and the
 * accessor `watchValue()` returns read the same stores, so they too show a write after the next
 * flush. Each option but the `initial*` ones is read when it is used. `mode` and the
 * `forceUpdate` of `setFieldValue` are accepted and change nothing: an input bound with
 * `getInputProps` always gets a live `value` or `checked`, and `form.key(path)` changes only on
 * `reset` and the first `initialize`.
 *
 * A validation that a newer one of the same scope (the form, or one path) or a reset supersedes
 * writes nothing and resolves with `superseded: true`. `onSubmit` then calls neither handler.
 * `onSubmit` hands `handleSubmit` the transformed values it validated. When validation is
 * asynchronous, it prevents the event's default at once. On success it then resumes the submit
 * with the form's `requestSubmit` and the submit button that was pressed, so the browser checks
 * its constraints and the button's `formaction` and value reach the submit. It resumes only when
 * the event would have submitted the form, `onSubmitPreventDefault` is not `"always"`, its
 * default, and the values are still the ones it validated. It resumes in a task of its own once
 * the event's dispatch has ended, and a reset, a newer submit or disposal drops it. The resumed
 * `submit` event skips this form's `onSubmit` once, and a browser without `requestSubmit` gets
 * `submit()`. On failure, `onSubmit` focuses the first element under the event's form whose
 * `data-path` has an error, unless `focusFirstErrorOnSubmit` is `false`. Disposing the form's
 * owner clears its debounce timers and aborts its validations.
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
): FormMembers<Values, Values | TransformedValues, boolean> {
  type FormReturn = FormMembers<Values, Values | TransformedValues, boolean>;
  const staged = createStaged<FormState<Values>, FormView<Values>>(
    {
      values: options?.initialValues ?? ({} as Values),
      snapshot: options?.initialValues ?? ({} as Values),
      errors: filterErrors(options?.initialErrors),
      touched: options?.initialTouched ?? {},
      dirty: options?.initialDirty ?? {},
      initialized: false,
      formKey: 0,
      timing: idleTiming(),
    },
    viewOf,
  );
  const state = staged.read;
  const clearsErrorOnChange = () => options?.clearInputErrorOnChange ?? true;
  const controllers = new Map<Scope, AbortController>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const resumes = new Set<ReturnType<typeof setTimeout>>();
  const lifetime = { disposed: false };

  const advance = (event: TimingEvent, unseen = false): boolean => {
    if (lifetime.disposed) return false;
    const step = timingAfter(state().timing, event);
    const patch = { timing: step.timing };
    if (unseen || seesSame(staged.published().timing, step.timing)) staged.stage(patch);
    else staged.write(patch);
    return step.current;
  };

  const signalFor = (scope: Scope) => {
    controllers.get(scope)?.abort();
    const controller = new AbortController();
    controllers.set(scope, controller);
    return controller.signal;
  };

  const clearTimer = (path: string) => {
    clearTimeout(timers.get(path));
    timers.delete(path);
  };

  const dropResumes = () => {
    for (const timer of resumes) clearTimeout(timer);
    resumes.clear();
  };

  const stopAll = () => {
    for (const controller of controllers.values()) controller.abort();
    controllers.clear();
    for (const path of Array.from(timers.keys())) clearTimer(path);
    dropResumes();
  };

  const owner = getOwner();
  if (owner !== null) {
    onCleanup(() => {
      lifetime.disposed = true;
      stopAll();
    });
  }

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
    if (values === previous) return false;
    valuesChanged(previous);
    watchers.notifyField(path, previous, values);
    return true;
  };

  const validated = <Result>(
    scope: Scope,
    run: (signal: AbortSignal) => Result | Promise<Result>,
    write: (result: Result) => void,
    superseded: Result,
  ): Result | Promise<Result> => {
    if (scope !== undefined) clearTimer(scope);
    const outcome = run(signalFor(scope));
    advance({ kind: "start", path: scope }, !isThenable(outcome));
    const ticket = state().timing.issued;
    const settle = (result: Result): Result => {
      if (!advance({ kind: "settle", path: scope, ticket })) return { ...superseded };
      controllers.delete(scope);
      write(result);
      return result;
    };
    if (!isThenable(outcome)) return settle(outcome);
    return Promise.resolve(outcome).then(settle, (error: unknown) => {
      advance({ kind: "settle", path: scope, ticket });
      throw error;
    });
  };

  const validate = () =>
    validated(
      undefined,
      (signal) =>
        validateValues(options?.validate, state().values, options?.resolveValidationError, signal),
      (result: FormValidationResult) => {
        setErrors(result.errors);
      },
      supersededForm,
    );

  const validateField = (path: string) =>
    validated(
      path,
      (signal) =>
        validateFieldValue(
          path,
          options?.validate,
          state().values,
          options?.resolveValidationError,
          signal,
        ),
      (result: FormFieldValidationResult) => {
        setFieldError(path, result.error);
      },
      supersededField,
    );

  const scheduleField = (path: string) => {
    if (lifetime.disposed) return;
    clearTimer(path);
    const delay = options?.validateDebounce ?? 0;
    if (delay <= 0) {
      void validateField(path);
      return;
    }
    advance({ kind: "wait", path });
    timers.set(
      path,
      setTimeout(() => {
        timers.delete(path);
        if (advance({ kind: "fire", path })) void validateField(path);
      }, delay),
    );
  };

  const setFieldValue = (path: string, value: unknown) => {
    const validates = shouldValidateOnChange(path, options?.validateInputOnChange ?? false);
    if ((options?.touchTrigger ?? "change") === "change") setFieldTouched(path, true);
    if (!validates && clearsErrorOnChange()) setFieldError(path, null);
    if (writeField(path, value, false) && validates) scheduleField(path);
  };

  const replaceValues = (values: Values, previous: Values) => {
    if (clearsErrorOnChange()) staged.write({ errors: {} });
    watchers.notifyChanged(previous, values);
  };

  const setValues: FormReturn["setValues"] = (update) => {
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
    stopAll();
    staged.write({
      values: snapshot,
      errors: {},
      dirty: {},
      touched: {},
      formKey: state().formKey + 1,
      timing: timingAfter(state().timing, { kind: "reset" }).timing,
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

  const setErrors: FormReturn["setErrors"] = (update) => {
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

  const isValid = (path?: string) => {
    staged.track();
    return path === undefined
      ? thenOrNow(
          validateValues(options?.validate, state().values, options?.resolveValidationError),
          (result) => !result.hasErrors,
        )
      : thenOrNow(
          validateFieldValue(
            path,
            options?.validate,
            state().values,
            options?.resolveValidationError,
          ),
          (result) => !result.hasError,
        );
  };

  const dataPathOf = (path: string) => {
    const name = options?.name;
    return name === undefined || name === "" ? path : `${name}-${path}`;
  };

  const submittedOnce = () => {
    advance({ kind: "submitted" });
  };

  const resuming = new Set<Element>();

  const resume = (root: Element, submitter: Element | undefined) => {
    resuming.add(root);
    try {
      submitNatively(root, submitter);
    } finally {
      resuming.delete(root);
    }
  };

  const resumeLater = (
    root: Element | undefined,
    submitter: Element | undefined,
    values: Values,
  ) => {
    if (root === undefined) return;
    const timer = setTimeout(() => {
      resumes.delete(timer);
      if (isDeepEqual(values, state().values)) resume(root, submitter);
    }, 0);
    resumes.add(timer);
  };

  const onSubmit: FormReturn["onSubmit"] = (handleSubmit, handleFailure) => (event) => {
    const root = formOf(event);
    if (event?.type === "submit" && root !== undefined && resuming.delete(root)) return;
    dropResumes();
    const prevents = options?.onSubmitPreventDefault ?? "always";
    const submits = wouldSubmit(event);
    const submitter = submitterOf(event, root);
    if (prevents === "always") event?.preventDefault();
    advance({ kind: "submit" });
    const values = state().values;
    const decide = (result: FormValidationResult, waited: boolean): unknown => {
      if (result.superseded === true) return undefined;
      if (result.hasErrors) {
        if (prevents === "validation-failed" && !waited) event?.preventDefault();
        if (options?.focusFirstErrorOnSubmit ?? true) {
          focusFirstOf(root, new Set(Object.keys(result.errors).map(dataPathOf)));
        }
        handleFailure?.(result.errors, values, event);
        return undefined;
      }
      const handled = handleSubmit(form.getTransformedValues(values), event);
      if (waited && submits && prevents !== "always") resumeLater(root, submitter, values);
      return handled;
    };
    const pending: { outcome: unknown } = { outcome: undefined };
    try {
      const validation = validate();
      const waited = isThenable(validation);
      if (waited) event?.preventDefault();
      pending.outcome = thenOrNow(validation, (result) => decide(result, waited));
    } finally {
      if (!isThenable(pending.outcome)) submittedOnce();
    }
    if (isThenable(pending.outcome)) void Promise.resolve(pending.outcome).finally(submittedOnce);
  };

  const valueAt = (path: string) => getPath(path, staged.view().values);

  const nodes = new Map<string, WeakRef<HTMLElement>[]>();

  const elementsAt = (path: string) =>
    (nodes.get(path) ?? []).flatMap((bound) => bound.deref() ?? []);

  const bindNode = (path: string) => (node: HTMLElement) => {
    nodes.set(
      path,
      [...elementsAt(path), node].map((element) => new WeakRef(element)),
    );
  };

  const getInputNode = (path: string) =>
    elementsAt(path)
      .filter((node) => node.isConnected)
      .toSorted(inDocumentOrder)
      .at(0) ?? null;

  const getInputProps = (path: string, inputOptions?: GetInputPropsOptions): InputProps => {
    const type = inputOptions?.type ?? "input";
    const withError = inputOptions?.withError ?? true;
    const withFocus = inputOptions?.withFocus ?? type !== "radio";
    const bound = boundInput(
      {
        value: () => valueAt(path),
        error: () => staged.view().errors[path],
        change: (value) => {
          setFieldValue(path, value);
        },
        focus: () => {
          setFieldTouched(path, true);
        },
        blur: () => {
          if (shouldValidateOnChange(path, options?.validateInputOnBlur ?? false)) {
            scheduleField(path);
          }
        },
      },
      { type, withError, withFocus, options: inputOptions },
    );
    const props: InputProps = Object.assign(bound, {
      "data-path": dataPathOf(path),
      ref: bindNode(path),
    });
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

  const form: FormReturn = {
    get values() {
      return staged.view().values;
    },
    get errors() {
      return staged.view().errors;
    },
    get initialized() {
      return staged.view().initialized;
    },
    get validating() {
      return staged.view().validating;
    },
    get submitting() {
      return staged.view().submitting;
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
    isValidating: (path) => {
      staged.track();
      return validatingAt(state().timing, path);
    },
    setSubmitting: (update) => {
      const current = state().timing.submitting;
      advance({
        kind: "set-submitting",
        submitting: typeof update === "function" ? update(current) : update,
      });
    },
    onSubmit,
    onReset: (event) => {
      event?.preventDefault();
      reset();
    },
    getInputProps: (path, inputOptions) =>
      getInputProps(path, inputOptions) as InputProps<FormPathValue<Values, typeof path>>,
    getInputNode,
    key: (path) => `${staged.view().formKey}-${path}`,
    watch: (path, subscriber) => {
      watchers.add(path, subscriber as FormFieldSubscriber<unknown>);
    },
    watchValue: (path) => () => valueAt(path) as never,
  };
  if (options?.name !== undefined && options.name !== "") {
    checkFormName(options.name);
    if (owner !== null) {
      createEffect(
        () => options.name ?? "",
        (name) => listenForActions(name, form),
      );
    }
  }
  return form;
}
