export type NativeSelectValue = string | number | string[];

const optionsWith = (select: HTMLSelectElement, value: NativeSelectValue) => {
  const texts = typeof value === "object" ? value : [String(value)];
  const matching = [...select.options].filter((option) => texts.includes(option.value));
  return select.multiple ? matching : matching.slice(0, 1);
};

export function showValue(select: HTMLSelectElement, value: NativeSelectValue): void {
  const chosen = optionsWith(select, value);
  if (select.multiple) {
    for (const option of select.options) option.selected = chosen.includes(option);
    return;
  }
  const shown = chosen[0] ?? [...select.options].find((option) => !option.disabled);
  if (shown !== undefined) shown.selected = true;
}

export function showDefaultValue(select: HTMLSelectElement, value: NativeSelectValue): void {
  if ([...select.options].some((option) => option.defaultSelected)) return;
  for (const option of optionsWith(select, value)) {
    option.defaultSelected = true;
    option.selected = true;
  }
}
