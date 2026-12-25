type ShownOption = { readonly value: string; readonly disabled: boolean };

export function optionToShow(
  held: string | undefined,
  options: readonly ShownOption[],
  shown: number,
): number {
  if (held === undefined) return shown;
  const matching = options.findIndex((option) => option.value === held);
  if (matching !== -1) return matching;
  const firstEnabled = options.findIndex((option) => !option.disabled);
  return firstEnabled === -1 ? shown : firstEnabled;
}
