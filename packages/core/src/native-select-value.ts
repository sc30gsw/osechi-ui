export type NativeSelectValue = string | number | string[];

const optionsWith = (select: HTMLSelectElement, value: NativeSelectValue) => {
  const texts = typeof value === "object" ? value : [String(value)];
  const matching = [...select.options].filter((option) => texts.includes(option.value));
  return select.multiple ? matching : matching.slice(0, 1);
};

function selectFirstEnabled(select: HTMLSelectElement): void {
  const first = [...select.options].find((option) => !option.disabled);
  if (first !== undefined) first.selected = true;
}

export function showValue(select: HTMLSelectElement, value: NativeSelectValue): void {
  const chosen = optionsWith(select, value);
  if (select.multiple) {
    for (const option of select.options) option.selected = chosen.includes(option);
    return;
  }
  const [shown] = chosen;
  if (shown === undefined) selectFirstEnabled(select);
  else shown.selected = true;
}

export function showDefaultValue(select: HTMLSelectElement, value: NativeSelectValue): void {
  if ([...select.options].some((option) => option.defaultSelected)) return;
  const chosen = optionsWith(select, value);
  for (const option of chosen) {
    option.defaultSelected = true;
    option.selected = true;
  }
  if (chosen.length === 0 && !select.multiple) selectFirstEnabled(select);
}
