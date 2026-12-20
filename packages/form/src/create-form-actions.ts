import { actionNames, checkFormName, dispatchAction } from "#/src/internal-actions.ts";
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
  return Object.fromEntries(
    actionNames().map((action) => [
      action,
      (...args: unknown[]) => {
        dispatchAction(name, action, args);
      },
    ]),
  ) as FormActions<Values>;
}
