import { optionToShow } from "#/src/native-select-states.ts";

export type NativeSelectValue = string | number | string[];

export const ownValue = (value: NativeSelectValue | null | undefined) =>
  typeof value === "object" && value !== null ? [...value] : (value ?? undefined);

const textsOf = (value: NativeSelectValue) => (typeof value === "object" ? value : [String(value)]);

export function hasOptionOf(select: HTMLSelectElement, value: NativeSelectValue): boolean {
  const texts = textsOf(value);
  return texts.length === 0 || [...select.options].some((option) => texts.includes(option.value));
}

export function showValue(select: HTMLSelectElement, value: NativeSelectValue | undefined): void {
  const options = [...select.options];
  if (select.multiple) {
    if (value === undefined) return;
    const texts = textsOf(value);
    for (const option of options) option.selected = texts.includes(option.value);
    return;
  }
  const held = value === undefined ? undefined : textsOf(value)[0];
  const next = optionToShow(held, options, select.selectedIndex);
  if (next !== select.selectedIndex) select.selectedIndex = next;
}

export function showDefaultValue(select: HTMLSelectElement, value: NativeSelectValue): void {
  const options = [...select.options];
  if (options.some((option) => option.defaultSelected)) return;
  const texts = textsOf(value);
  const matching = options.filter((option) => texts.includes(option.value));
  for (const option of select.multiple ? matching : matching.slice(0, 1)) {
    option.defaultSelected = true;
  }
  showValue(select, value);
}
