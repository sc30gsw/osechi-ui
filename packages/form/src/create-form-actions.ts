import { checkFormName, dispatchAction } from "#/src/internal-actions.ts";
import { type FormActions } from "#/src/types.ts";

/**
 * Commands for the form created with the same `name`, callable from anywhere on the page: each
 * dispatches a `CustomEvent` named `osechi-form:<name>:<action>` on `window`, and every mounted
 * `createForm({ name })` with that name runs the command. Call them in the browser, as from an
 * event handler: creating them reads nothing, but a call needs `window`. There is no action for
 * `replaceListItem`, `resetField`, `initialize` or `setSubmitting`. Throws when `name` holds
 * anything but letters, digits and dashes.
 *
 * ```ts
 * const actions = createFormActions<{ email: string }>("login");
 * actions.setFieldValue("email", "ada@example.com");
 * ```
 */
export function createFormActions<Values extends object = Record<string, unknown>>(
  name: string,
): FormActions<Values> {
  checkFormName(name);
  return {
    setFieldValue: (path, value) => {
      dispatchAction(name, "setFieldValue", { path, value });
    },
    setValues: (values) => {
      dispatchAction(name, "setValues", values);
    },
    setInitialValues: (values) => {
      dispatchAction(name, "setInitialValues", values);
    },
    setErrors: (errors) => {
      dispatchAction(name, "setErrors", errors);
    },
    setFieldError: (path, error) => {
      dispatchAction(name, "setFieldError", { path, error });
    },
    clearFieldError: (path) => {
      dispatchAction(name, "clearFieldError", path);
    },
    clearErrors: () => {
      dispatchAction(name, "clearErrors", undefined);
    },
    reset: () => {
      dispatchAction(name, "reset", undefined);
    },
    validate: () => {
      dispatchAction(name, "validate", undefined);
    },
    validateField: (path) => {
      dispatchAction(name, "validateField", path);
    },
    reorderListItem: (path, payload) => {
      dispatchAction(name, "reorderListItem", { path, payload });
    },
    removeListItem: (path, index) => {
      dispatchAction(name, "removeListItem", { path, index });
    },
    insertListItem: (path, item, index) => {
      dispatchAction(name, "insertListItem", { path, item, index });
    },
    setDirty: (update) => {
      dispatchAction(name, "setDirty", update);
    },
    setTouched: (update) => {
      dispatchAction(name, "setTouched", update);
    },
    resetDirty: (values) => {
      dispatchAction(name, "resetDirty", values);
    },
    resetTouched: () => {
      dispatchAction(name, "resetTouched", undefined);
    },
  };
}
