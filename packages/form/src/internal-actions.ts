import {
  type ErrorsUpdate,
  type FormActionName,
  type FormMembers,
  type ReorderPayload,
  type RuleResult,
  type StatusUpdate,
  type ValuesUpdate,
} from "#/src/types.ts";

type Loose = Record<string, unknown>;

type ActionForm = FormMembers<Loose, unknown, boolean>;

type ActionDetails = {
  setFieldValue: { path: string; value: unknown };
  setValues: ValuesUpdate<Loose>;
  setInitialValues: Loose;
  setErrors: ErrorsUpdate;
  setFieldError: { path: string; error: RuleResult };
  clearFieldError: string;
  clearErrors: undefined;
  reset: undefined;
  validate: undefined;
  validateField: string;
  reorderListItem: { path: string; payload: ReorderPayload };
  removeListItem: { path: string; index: number };
  insertListItem: { path: string; item: unknown; index: number | undefined };
  setDirty: StatusUpdate;
  setTouched: StatusUpdate;
  resetDirty: Loose | undefined;
  resetTouched: undefined;
};

type BrowserCallback<Args extends unknown[], Result> = (...args: Args) => Result;

type Handlers = { [Action in FormActionName]: (detail: ActionDetails[Action]) => void };

const eventPrefix = "osechi-form";

export const actionEvents: Readonly<Record<FormActionName, string>> = Object.freeze({
  setFieldValue: "set-field-value",
  setValues: "set-values",
  setInitialValues: "set-initial-values",
  setErrors: "set-errors",
  setFieldError: "set-field-error",
  clearFieldError: "clear-field-error",
  clearErrors: "clear-errors",
  reset: "reset",
  validate: "validate",
  validateField: "validate-field",
  reorderListItem: "reorder-list-item",
  removeListItem: "remove-list-item",
  insertListItem: "insert-list-item",
  setDirty: "set-dirty",
  setTouched: "set-touched",
  resetDirty: "reset-dirty",
  resetTouched: "reset-touched",
});

export function actionEventName(name: string, action: FormActionName): string {
  return `${eventPrefix}:${name}:${actionEvents[action]}`;
}

export function checkFormName(name: string): void {
  if (!/^[0-9a-zA-Z-]+$/.test(name)) {
    throw new Error(
      `[@osechi/form] Form name "${name}" is invalid, it should contain only letters, numbers and dashes`,
    );
  }
}

function handlersOf(form: ActionForm): Handlers {
  return {
    setFieldValue: ({ path, value }) => {
      form.setFieldValue(path, value);
    },
    setValues: (values) => {
      form.setValues(values);
    },
    setInitialValues: (values) => {
      form.setInitialValues(values);
    },
    setErrors: (errors) => {
      form.setErrors(errors);
    },
    setFieldError: ({ path, error }) => {
      form.setFieldError(path, error);
    },
    clearFieldError: (path) => {
      form.clearFieldError(path);
    },
    clearErrors: () => {
      form.clearErrors();
    },
    reset: () => {
      form.reset();
    },
    validate: () => {
      void form.validate();
    },
    validateField: (path) => {
      void form.validateField(path);
    },
    reorderListItem: ({ path, payload }) => {
      form.reorderListItem(path, payload);
    },
    removeListItem: ({ path, index }) => {
      form.removeListItem(path, index);
    },
    insertListItem: ({ path, item, index }) => {
      form.insertListItem(path, item, index);
    },
    setDirty: (update) => {
      form.setDirty(update);
    },
    setTouched: (update) => {
      form.setTouched(update);
    },
    resetDirty: (values) => {
      form.resetDirty(values);
    },
    resetTouched: () => {
      form.resetTouched();
    },
  };
}

function listenerFor<Action extends FormActionName>(handlers: Handlers, action: Action) {
  return (event: Event) => {
    handlers[action](Reflect.get(event, "detail") as ActionDetails[Action]);
  };
}

export function listenForActions<Values>(
  name: string,
  form: FormMembers<Values, unknown, boolean>,
): () => void {
  const handlers = handlersOf(form as unknown as ActionForm);
  const listeners = Object.keys(actionEvents).map((action) => ({
    type: actionEventName(name, action as FormActionName),
    listener: listenerFor(handlers, action as FormActionName),
  }));
  for (const { type, listener } of listeners) window.addEventListener(type, listener);
  return () => {
    for (const { type, listener } of listeners) window.removeEventListener(type, listener);
  };
}

export const dispatchAction: BrowserCallback<[string, FormActionName, unknown], void> = (
  name,
  action,
  detail,
) => {
  window.dispatchEvent(new CustomEvent(actionEventName(name, action), { detail }));
};
