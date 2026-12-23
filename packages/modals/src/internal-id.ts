export function modalIdOf(given: { readonly modalId?: string }): string {
  return given.modalId ?? `osechi-${Math.random().toString(36).slice(2, 11)}`;
}
