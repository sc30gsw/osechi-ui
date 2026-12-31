import { randomId } from "@osechi/primitives";

export function modalIdOf(given: { readonly modalId?: string }): string {
  return given.modalId || randomId();
}
