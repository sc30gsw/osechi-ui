import { type FormActionName, type FormMembers } from "#/src/types.ts";

type Detail = "argument" | readonly string[];

export type BrowserCallback<Args extends unknown[], Result> = (...args: Args) => Result;

const eventPrefix = "osechi-form";

const detailOfAction: Readonly<Record<FormActionName, Detail>> = Object.freeze({
  setFieldValue: ["path", "value"],
  setValues: "argument",
  setInitialValues: "argument",
  setErrors: "argument",
  setFieldError: ["path", "error"],
  clearFieldError: "argument",
  clearErrors: "argument",
  reset: "argument",
  validate: "argument",
  validateField: "argument",
  reorderListItem: ["path", "payload"],
  removeListItem: ["path", "index"],
  insertListItem: ["path", "item", "index"],
  setDirty: "argument",
  setTouched: "argument",
  resetDirty: "argument",
  resetTouched: "argument",
});

export function actionNames(): FormActionName[] {
  return Object.keys(detailOfAction) as FormActionName[];
}

function actionEventName(name: string, action: FormActionName): string {
  const words = action.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  return `${eventPrefix}:${name}:${words}`;
}

function detailFrom(action: FormActionName, args: readonly unknown[]): unknown {
  const detail = detailOfAction[action];
  return detail === "argument"
    ? args[0]
    : Object.fromEntries(detail.map((key, index) => [key, args[index]]));
}

function argumentsFrom(action: FormActionName, detail: unknown): unknown[] {
  const keys = detailOfAction[action];
  return keys === "argument" ? [detail] : keys.map((key) => Reflect.get(Object(detail), key));
}

export function checkFormName(name: string): void {
  if (!/^[0-9a-zA-Z-]+$/.test(name)) {
    throw new Error(
      `[@osechi/form] Form name "${name}" is invalid, it should contain only letters, numbers and dashes`,
    );
  }
}

export function listenForActions<Values>(
  name: string,
  form: FormMembers<Values, unknown, boolean>,
): () => void {
  const listeners = actionNames().map((action) => ({
    type: actionEventName(name, action),
    listener: (event: Event) => {
      Reflect.apply(form[action], form, argumentsFrom(action, Reflect.get(event, "detail")));
    },
  }));
  for (const { type, listener } of listeners) window.addEventListener(type, listener);
  return () => {
    for (const { type, listener } of listeners) window.removeEventListener(type, listener);
  };
}

export const dispatchAction: BrowserCallback<[string, FormActionName, readonly unknown[]], void> = (
  name,
  action,
  args,
) => {
  window.dispatchEvent(
    new CustomEvent(actionEventName(name, action), { detail: detailFrom(action, args) }),
  );
};
