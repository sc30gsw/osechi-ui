import { createEffect, getOwner, onCleanup } from "solid-js";
import { checkFormName, listenForActions } from "#/src/internal-actions.ts";
import { type Follow, followRows, placesOf } from "#/src/internal-follow.ts";
import { createFieldWrites } from "#/src/internal-form-field.ts";
import { boundInput, createInputNodes, plainOf } from "#/src/internal-input.ts";
import {
  landedErrors,
  type ListOperation,
  moveListKeys,
  slotsAfter,
  unjudgedRow,
} from "#/src/internal-lists.ts";
import { isAtOrUnder } from "#/src/internal-path-text.ts";
import { changeListAt, childOf, getPath, hasPath, setPath } from "#/src/internal-paths.ts";
import { createStaged } from "#/src/internal-staged.ts";
import {
  changedDirty,
  type DirtyState,
  filterErrors,
  getStatus,
  givenDirty,
  isError,
  refreshedDirty,
  updatedDirty,
} from "#/src/internal-status.ts";
import { isThenable, thenOrNow } from "#/src/internal-outcome.ts";
import { createRuns, timingReset } from "#/src/internal-runs.ts";
import { createAnswers, createSubmissions } from "#/src/internal-submissions.ts";
import {
  createResumes,
  focusFirstOf,
  formOf,
  submitterOf,
  wouldSubmit,
} from "#/src/internal-submit.ts";
import { idleTiming, type Timing } from "#/src/internal-timing.ts";
import {
  shouldValidateOnChange,
  ruleForPath,
  validateFieldValue,
  validateValues,
} from "#/src/internal-validate.ts";
import { isDeepEqual } from "#/src/internal-values.ts";
import { createWatchers } from "#/src/internal-watch.ts";
import {
  type CreateFieldReturn,
  type CreateFormInput,
  type CreateFormOptions,
  type CreateFormReturn,
  type FieldInputPropsOptions,
  type FormErrors,
  type FormFieldSubscriber,
  type FormFieldValidationResult,
  type FormMembers,
  type FormValidateInput,
  type FormRulesResult,
  type FormValidationResult,
  type FormStatus,
  type GetFieldOptions,
  type GetInputPropsOptions,
  type GetInputPropsType,
  type InputProps,
  type RuleResult,
  type SyncFormRulesRecord,
} from "#/src/types.ts";

type FormState<Values> = {
  values: Values;
  snapshot: Values;
  errors: FormErrors;
  touched: FormStatus;
  dirty: DirtyState;
  initialized: boolean;
  timing: Timing;
};

type FormView<Values> = Pick<FormState<Values>, "values" | "errors" | "initialized"> & {
  validating: boolean;
  submitting: boolean;
};

function validatingAt(timing: Timing, path?: string): boolean {
  return path === undefined
    ? timing.form !== 0 || timing.fields.size > 0 || timing.waiting.size > 0
    : timing.fields.has(path) || timing.waiting.has(path);
}

function seesSame(shown: Timing, next: Timing): boolean {
  return (
    validatingAt(shown) === validatingAt(next) &&
    shown.submitting === next.submitting &&
    Array.from(shown.fields.keys())
      .concat(Array.from(shown.waiting))
      .every((path) => validatingAt(next, path)) &&
    Array.from(next.fields.keys())
      .concat(Array.from(next.waiting))
      .every((path) => validatingAt(shown, path))
  );
}

function viewOf<Values>(state: FormState<Values>): FormView<Values> {
  return {
    values: state.values,
    errors: state.errors,
    initialized: state.initialized,
    validating: validatingAt(state.timing),
    submitting: state.timing.submitting,
  };
}

const supersededField: FormFieldValidationResult = Object.freeze({
  hasError: false,
  error: null,
  superseded: true,
});

function withoutKey<Value>(record: Readonly<Record<string, Value>>, key: string) {
  return Object.fromEntries(Object.entries(record).filter(([own]) => own !== key));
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
 * flush. Each option but the `initial*` ones is read when it is used. `mode` is
 * accepted and changes nothing: an input bound with `getInputProps` always gets a live `value` or
 * `checked`. `forceUpdate: false` of `setFieldValue` only keeps the `onExternalWrite` of
 * `createFormField` from running.
 *
 * `setValues` and `setFieldValue` clear the errors of each field they set and of the fields inside
 * it, and keep every other error, unless `clearInputErrorOnChange` is `false`. When
 * `validateInputOnChange` is `true` or names the field, `setFieldValue` clears none, and the
 * validation that follows a changed value replaces the error of exactly that field, not those
 * inside it. Its old error goes at once when the validation waits on `validateDebounce` or is
 * asynchronous, and `isValidating` answers `true` for a field that waits. Call `clearErrors()` to
 * drop every error.
 *
 * `resetField` restores the value of its field, clears its errors and those inside it, and drops
 * the validations of the field, of what is inside it and of each object or list that holds it, in
 * flight or waiting on `validateDebounce`. A validation of the whole form goes on, and loses only
 * the errors it finds in that field. `getField` gives one field of the form with the members
 * of `createField`, for a component that takes either; its `reset()` also clears the touched state.
 * `focusInput` focuses the element bound to a path, or else the first control inside it that can
 * take the focus, or else, for a native radio, the next one of its group. A control inside marked
 * `data-form-focus` comes before them all.
 *
 * `isDirty(path)` answers with the flag set for exactly that path, dotted paths included, by a
 * write, `setDirty` or `initialDirty`. With no such flag it compares the value with the initial
 * one. `setInitialValues` and the first `initialize` set the flags again, but for one the app set
 * by `setDirty` or `initialDirty`, which stays until its field, a parent or a child is written.
 * `isDirty()` is true when any flag is, and compares all values when there is none.
 *
 * `insertListItem`, `removeListItem`, `reorderListItem` and `replaceListItem` move a validation in
 * flight, or one waiting on `validateDebounce`, with its rows: each error lands on the row it
 * judged. A replaced row is a new row. The errors, the touched state and the waiting validation of
 * a removed or replaced row go, and its `validateField` resolves with `superseded: true`. So does
 * one in flight of the list itself or of what holds it, while one that waits still runs. A row put
 * in after `validate()` started keeps its errors. A list command also clears the error of the list,
 * unless `clearInputErrorOnChange` is `false`, or runs the rule of the list when it has one and
 * `validateInputOnChange` names it. The errors `validate()` resolves with and `onSubmit` hands
 * `handleFailure` keep the paths they were judged at. `setValues` and `setFieldValue` move nothing.
 * The index of an insert and the `to` of a reorder count as `splice` counts its start, so a
 * negative one counts from the end.
 *
 * A validation that a newer one of the same scope (the form, or one path) or a reset supersedes
 * writes nothing. An older `validate()` resolves with the newest result, and an older
 * `validateField()` with `superseded: true`. A `validate()` from before a reset first waits for its
 * own rule, and resolves with its own result when no validation started since. When `validate()`
 * supersedes the validation of a submit, the submit waits for the newest result. A reset drops the
 * submit, which then calls neither handler, and so does a newer submit unless that one's validation
 * throws at once. `onSubmit`
 * hands `handleSubmit` the transformed values that were validated. When validation is asynchronous,
 * it prevents the event's default at once. On success it then resumes the submit with the form's
 * `requestSubmit` and the submit button that was pressed, so the browser checks its constraints and
 * the button's `formaction` and value reach the submit. It resumes only when the event would have
 * submitted the form, `onSubmitPreventDefault` is not `"always"`, its default, and the values are
 * still the ones it validated. It resumes in a task of its own once the event's dispatch has ended,
 * and a reset, a newer submit or disposal drops it. The resumed `submit` event skips this form's
 * `onSubmit` once, and a browser without `requestSubmit` gets `submit()`. On failure, `onSubmit`
 * focuses the first element under the event's form whose `data-path` has an error, unless
 * `focusFirstErrorOnSubmit` is `false`. Disposing the form's owner clears its debounce timers and
 * aborts its validations.
 *
 * ```tsx
 * const form = createForm({ initialValues: { email: "" }, validate: { email: isEmail("Invalid email") } });
 * <input {...form.getInputProps("email")} />;
 * ```
 */
export function createForm<
  Values extends object,
  TransformedValues = Values,
  Result extends FormRulesResult = FormRulesResult,
>(
  options: CreateFormInput<Values, TransformedValues, (values: Values) => Result> & {
    validate: (values: Values) => Result;
  },
): CreateFormReturn<Values, TransformedValues, (values: Values) => Result>;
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
  options: CreateFormOptions<Values, Values | TransformedValues, FormValidateInput<Values>> = {},
): FormMembers<Values, Values | TransformedValues, boolean> {
  type FormReturn = FormMembers<Values, Values | TransformedValues, boolean>;
  type FormField = Omit<CreateFieldReturn<unknown>, "getInputProps"> & {
    getInputProps: (options?: FieldInputPropsOptions) => InputProps;
  };
  const staged = createStaged<FormState<Values>, FormView<Values>>(
    {
      values: options.initialValues ?? ({} as Values),
      snapshot: options.initialValues ?? ({} as Values),
      errors: filterErrors(options.initialErrors),
      touched: options.initialTouched ?? {},
      dirty: givenDirty(options.initialDirty ?? {}),
      initialized: false,
      timing: idleTiming(),
    },
    viewOf,
  );
  const state = staged.read;
  const clearsErrorOnChange = () => options.clearInputErrorOnChange ?? true;
  const runs = createRuns(staged, seesSame);
  const { advance } = runs;
  type Timer = { path: string; handle: ReturnType<typeof setTimeout> };
  const timers = new Map<string, Timer>();
  const resumes = createResumes();
  type Verdict = { result: FormValidationResult; values: Values };
  const answers = createAnswers<Verdict>();
  const submissions = createSubmissions(runs);

  const clearTimer = (path: string) => {
    clearTimeout(timers.get(path)?.handle);
  };

  const moveTimers = (follow: Follow) => {
    const before = Array.from(timers.values());
    timers.clear();
    for (const timer of before) {
      const path = follow(timer.path);
      if (path === undefined) {
        clearTimeout(timer.handle);
        continue;
      }
      timer.path = path;
      timers.set(path, timer);
    }
  };

  const stopAll = () => {
    runs.stop();
    for (const { handle } of timers.values()) clearTimeout(handle);
    resumes.drop();
  };

  const owner = getOwner();
  if (owner !== null) onCleanup(stopAll);

  const isTouched = (path?: string) => getStatus(state().touched, path);
  const isDirty = (path?: string) => {
    const { values, snapshot } = state();
    const dirty = state().dirty.flags;
    if (path === undefined) {
      return Object.keys(dirty).length > 0 ? getStatus(dirty) : !isDeepEqual(values, snapshot);
    }
    const flag = childOf(dirty, path);
    if (typeof flag === "boolean") return flag;
    return !isDeepEqual(getPath(path, values), getPath(path, snapshot));
  };
  const watchers = createWatchers(
    { touched: (path) => isTouched(path), dirty: (path) => isDirty(path) },
    () => options.cascadeUpdates === true,
  );

  const valuesChanged = (previous: Values) => {
    options.onValuesChange?.(state().values, previous);
  };

  const setFieldError = (path: string, error: RuleResult) => {
    const { errors } = state();
    if (!isError(error)) {
      if (errors[path] !== undefined) staged.write({ errors: withoutKey(errors, path) });
    } else if (errors[path] !== error) {
      staged.write({ errors: { ...errors, [path]: error } });
    }
  };
  const clearErrorsOf = (paths: readonly string[]) => {
    const { errors } = state();
    const kept = Object.entries(errors).filter(
      ([key]) => !paths.some((path) => isAtOrUnder(key, path)),
    );
    if (kept.length < Object.keys(errors).length)
      staged.write({ errors: Object.fromEntries(kept) });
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
    const values = !clear && Object.is(current, next) ? previous : setPath(path, next, previous);
    staged.write({
      values,
      dirty: updatedDirty(state().dirty, path, values, state().snapshot, clear),
    });
    if (values === previous) return false;
    valuesChanged(previous);
    watchers.notifyField(path, previous, values);
    return true;
  };

  const judge = () => {
    const { values } = state();
    return answers.ask(() =>
      runs.run<FormValidationResult, Verdict>({
        scope: undefined,
        start: (signal) =>
          validateValues(options.validate, values, options.resolveValidationError, signal),
        current: (result, follow, unjudged) => {
          const places = placesOf(Object.keys(result.errors), follow);
          setErrors(landedErrors(state().errors, result.errors, places, unjudged));
          return { result, values };
        },
        superseded: (result) => ({ result, values }),
      }),
    );
  };

  const validate = () => judge().onNewest(({ result }) => result);

  const afterForm = (
    result: FormFieldValidationResult,
  ): FormFieldValidationResult | Promise<FormFieldValidationResult> => {
    if (typeof options.validate !== "function" || runs.disposed() || state().timing.form !== 0) {
      return result;
    }
    const told = () => result;
    return answers.pending()?.then(told, told) ?? result;
  };

  const validateField = (path: string) =>
    runs.run<FormFieldValidationResult, FormFieldValidationResult>({
      scope: path,
      start: (signal) =>
        validateFieldValue(
          path,
          options.validate,
          state().values,
          options.resolveValidationError,
          signal,
        ),
      current: (result, follow) => {
        const at = follow(path);
        if (at !== undefined) setFieldError(at, result.error);
        return afterForm(result);
      },
      superseded: () => afterForm({ ...supersededField }),
    });

  const scheduleField = (path: string) => {
    if (runs.disposed()) return;
    clearTimer(path);
    setFieldError(path, null);
    const delay = options.validateDebounce ?? 0;
    if (delay <= 0) {
      void validateField(path);
      return;
    }
    runs.wait(path);
    const timer: Timer = {
      path,
      handle: setTimeout(() => {
        if (!advance({ kind: "fire", path: timer.path })) return;
        setFieldError(timer.path, null);
        void validateField(timer.path);
      }, delay),
    };
    timers.set(path, timer);
  };

  const setFieldValue = (path: string, value: unknown) => {
    const validates = shouldValidateOnChange(path, options.validateInputOnChange ?? false);
    if ((options.touchTrigger ?? "change") === "change") setFieldTouched(path, true);
    if (!validates && clearsErrorOnChange()) clearErrorsOf([path]);
    if (writeField(path, value, false) && validates) scheduleField(path);
  };

  const writes = createFieldWrites(
    (path) => plainOf(valueAt(path)),
    (path) => getPath(path, state().values),
  );

  const writeFieldValue: FormReturn["setFieldValue"] = (path, value, given) => {
    setFieldValue(path, value);
    if (given?.forceUpdate !== false) writes.tell(path);
  };

  const setValues: FormReturn["setValues"] = (update) => {
    const previous = state().values;
    const resolved = typeof update === "function" ? update(previous) : update;
    const values = { ...previous, ...resolved };
    const fields = Object.keys(resolved);
    const dirty = fields.reduce(
      (current, key) => updatedDirty(current, key, values, state().snapshot),
      state().dirty,
    );
    staged.write({ values, dirty });
    valuesChanged(previous);
    if (clearsErrorOnChange()) clearErrorsOf(fields);
    watchers.notifyChanged(previous, values);
    for (const path of fields) writes.tell(path);
  };

  const initialize = (values: Values) => {
    const previous = state().values;
    const first = !state().initialized;
    if (first) {
      const initialized = { ...previous, ...values };
      staged.write({
        initialized: true,
        values: initialized,
        snapshot: values,
        dirty: refreshedDirty(state().dirty, initialized, values),
      });
      valuesChanged(previous);
    }
    if (clearsErrorOnChange()) staged.write({ errors: {} });
    watchers.notifyChanged(previous, state().values);
    if (first) writes.tell();
  };

  const reset = () => {
    const previous = state().values;
    const { snapshot } = state();
    stopAll();
    answers.forget();
    submissions.clear();
    staged.write({
      values: snapshot,
      errors: {},
      dirty: givenDirty({}),
      touched: {},
      timing: timingReset(state().timing),
    });
    valuesChanged(previous);
    watchers.notifyChanged(previous, snapshot);
    writes.tell();
  };

  const resetField = (path: string) => {
    const errors: Follow = (key) => (isAtOrUnder(key, path) ? undefined : key);
    const scopes: Follow = (key) => (isAtOrUnder(path, key) ? undefined : errors(key));
    moveTimers(scopes);
    runs.move(errors, path, scopes);
    clearErrorsOf([path]);
    const { values, snapshot, dirty } = state();
    if (!hasPath(path, snapshot)) {
      staged.write({ dirty: updatedDirty(dirty, path, values, snapshot, true) });
      return;
    }
    const value = getPath(path, snapshot);
    writeField(path, () => value, true);
    writes.tell(path);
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
    const slots = Array.from({ length }, (_row, index) => index);
    const { errors, touched, dirty, snapshot } = state();
    const validates =
      ruleForPath(path, options.validate, values) !== undefined &&
      shouldValidateOnChange(path, options.validateInputOnChange ?? false);
    staged.write(
      {
        values,
        errors: moveListKeys(path, operation, errors, length),
        touched: moveListKeys(path, operation, touched, length),
        dirty: updatedDirty(dirty, path, values, snapshot),
      },
      { at: ["values", ...path.split(".")], slots: slotsAfter(operation, slots) },
    );
    const follow = followRows(path, operation, length);
    const running: Follow = (key) => (isAtOrUnder(path, key) ? undefined : follow(key));
    moveTimers(follow);
    runs.move(follow, unjudgedRow(path, operation, length), running, follow);
    if (!validates && clearsErrorOnChange()) setFieldError(path, null);
    valuesChanged(previous);
    watchers.notifyChanged(previous, values);
    if (validates) scheduleField(path);
    writes.tell(path);
  };

  const isValid = (path?: string) => {
    staged.track();
    return path === undefined
      ? thenOrNow(
          validateValues(options.validate, state().values, options.resolveValidationError),
          (result) => !result.hasErrors,
        )
      : thenOrNow(
          validateFieldValue(
            path,
            options.validate,
            state().values,
            options.resolveValidationError,
          ),
          (result) => !result.hasError,
        );
  };

  const dataPathOf = (path: string) => (options.name ? `${options.name}-${path}` : path);

  const onSubmit: FormReturn["onSubmit"] = (handleSubmit, handleFailure) => (event) => {
    const root = formOf(event);
    if (event?.type === "submit" && resumes.skips(root)) return;
    resumes.drop();
    const prevents = options.onSubmitPreventDefault ?? "always";
    const submits = wouldSubmit(event);
    const submitter = submitterOf(event);
    if (prevents === "always") event?.preventDefault();
    const handle = ({ result, values }: Verdict, waited: boolean) => {
      if (result.hasErrors) {
        if (prevents === "validation-failed" && !waited) event?.preventDefault();
        if (options.focusFirstErrorOnSubmit ?? true) {
          focusFirstOf(root, new Set(Object.keys(state().errors).map(dataPathOf)));
        }
        handleFailure?.(result.errors, values, event);
        return undefined;
      }
      const handled = handleSubmit(form.getTransformedValues(values), event);
      if (waited && submits && prevents !== "always")
        resumes.later(root, submitter, () => isDeepEqual(values, state().values));
      return handled;
    };
    const { submission, judged } = submissions.begin(judge);
    const { own, answer, onNewest } = judged;
    if (!isThenable(answer)) {
      submissions.decide(submission, () => handle(answer, false));
      return;
    }
    event?.preventDefault();
    submissions.surfaceWhileUndecided(submission, own);
    void onNewest(
      (verdict) => {
        submissions.decide(submission, () => handle(verdict, true));
      },
      () => {
        submissions.end(submission);
      },
    );
  };

  const valueAt = (path: string) => getPath(path, staged.view().values);

  const nodes = createInputNodes();

  const getInputProps = (path: string, inputOptions?: GetInputPropsOptions): InputProps => {
    const type = inputOptions?.type ?? "input";
    const withError = inputOptions?.withError ?? true;
    const withFocus = inputOptions?.withFocus ?? type !== "radio";
    const bound = boundInput(
      {
        field: writes.field(path),
        error: () => staged.view().errors[path],
        change: (value) => {
          setFieldValue(path, value);
        },
        focus: () => {
          setFieldTouched(path, true);
        },
        blur: () => {
          if (shouldValidateOnChange(path, options.validateInputOnBlur ?? false)) {
            scheduleField(path);
          }
        },
      },
      { type, withError, withFocus, options: inputOptions },
    );
    const props: InputProps = Object.assign(bound, {
      "data-path": dataPathOf(path),
      ref: nodes.bind(path),
    });
    return mergedProps(
      props,
      options.enhanceGetInputProps?.({
        inputProps: props,
        field: path,
        options: { ...inputOptions, type, withError, withFocus },
        form,
      }),
    );
  };

  const resetTouchedOf = (path: string) => {
    const { touched } = state();
    staged.write({
      touched: Object.fromEntries(
        Object.entries(touched).filter(([key]) => !isAtOrUnder(key, path)),
      ),
    });
  };

  const getField = (
    path: string,
    fieldOptions?: GetFieldOptions<GetInputPropsType>,
  ): FormField => ({
    get error() {
      return form.errors[path] ?? null;
    },
    get isValidating() {
      return form.isValidating(path);
    },
    getInputProps: (inputOptions) => getInputProps(path, { ...fieldOptions, ...inputOptions }),
    getValue: () => {
      staged.track();
      return getPath(path, state().values);
    },
    setValue: (value) => {
      writeFieldValue(path as never, value as never);
    },
    reset: () => {
      resetTouchedOf(path);
      resetField(path);
    },
    validate: async () => (await validateField(path)).error,
    setError: (error) => {
      setFieldError(path, error);
    },
    isTouched: () => form.isTouched(path),
    isDirty: () => form.isDirty(path),
    resetTouched: () => {
      resetTouchedOf(path);
    },
  });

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
      const current = state();
      staged.write({
        snapshot: values,
        dirty: refreshedDirty(current.dirty, current.values, values),
      });
    },
    setValues,
    setFieldValue: writeFieldValue,
    initialize,
    reset,
    resetField,
    getTransformedValues: (values) => {
      const input = values ?? state().values;
      return options.transformValues ? options.transformValues(input) : input;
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
      staged.write({
        dirty:
          typeof update === "function"
            ? changedDirty(current, update(current.flags))
            : givenDirty(update),
      });
    },
    resetTouched: () => {
      staged.write({ touched: {} });
    },
    resetDirty: (values) => {
      const current = state().values;
      staged.write({
        snapshot: values ? { ...current, ...values } : current,
        dirty: givenDirty({}),
      });
    },
    getTouched: () => state().touched,
    getDirty: () => state().dirty.flags,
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
      return validatingAt(staged.published().timing, path);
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
    getInputProps: getInputProps as FormReturn["getInputProps"],
    getInputNode: nodes.first,
    focusInput: nodes.focus,
    getField: getField as unknown as FormReturn["getField"],
    watch: (path, subscriber) => {
      watchers.add(path, subscriber as FormFieldSubscriber<unknown>);
    },
    watchValue: (path) => () => valueAt(path) as never,
  };
  if (options.name) {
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
