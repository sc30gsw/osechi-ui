export type ComboboxTargetType = "input" | "button";

export type ComboboxIndexRequest = "active" | "selected";

export type ListedOptions = {
  readonly total: number;
  readonly isDisabled: (index: number) => boolean;
};

export type ComboboxKeyAction =
  | "open-and-select"
  | "select-next"
  | "select-previous"
  | "select-first"
  | "select-last"
  | "click-selected"
  | "open"
  | "close"
  | "toggle";

export type ComboboxPress = { readonly code: string; readonly key: string };

export type ComboboxAtPress = {
  readonly opened: boolean;
  readonly selectedIndex: number;
  readonly targetType: ComboboxTargetType;
  readonly isTyping: boolean;
};

export const noOption = -1;

function enabledFrom({ total, isDisabled }: ListedOptions, start: number, by: 1 | -1): number {
  for (let index = start; index >= 0 && index < total; index += by) {
    if (!isDisabled(index)) return index;
  }
  return noOption;
}

export function firstIndex(options: ListedOptions): number {
  return enabledFrom(options, 0, 1);
}

export function lastIndex(options: ListedOptions): number {
  return enabledFrom(options, options.total - 1, -1);
}

export function nextIndex(from: number, options: ListedOptions, loop: boolean): number {
  const after = enabledFrom(options, from + 1, 1);
  if (after !== noOption) return after;
  const around = loop ? firstIndex(options) : noOption;
  return around === noOption ? from : around;
}

export function previousIndex(from: number, options: ListedOptions, loop: boolean): number {
  const before = enabledFrom(options, Math.min(from, options.total) - 1, -1);
  if (before !== noOption) return before;
  const around = loop ? lastIndex(options) : noOption;
  return around === noOption ? from : around;
}

export function listedIndex(index: number, total: number): number {
  if (total === 0) return noOption;
  if (index >= total) return 0;
  return index < 0 ? total - 1 : index;
}

export function indexOnceUpdated(
  request: ComboboxIndexRequest,
  { selected, active }: { readonly selected: number; readonly active: number },
  selectedSince: boolean,
): number {
  if (request === "selected") return selected;
  return selectedSince && selected !== noOption ? selected : active;
}

export function keyActionOf(
  { code, key }: ComboboxPress,
  { opened, selectedIndex, targetType, isTyping }: ComboboxAtPress,
): ComboboxKeyAction | undefined {
  if (key === "Escape") return "close";
  if (opened && targetType === "button") {
    if (key === "Home") return "select-first";
    if (key === "End") return "select-last";
  }
  switch (code) {
    case "ArrowDown":
      return opened ? "select-next" : "open-and-select";
    case "ArrowUp":
      return opened ? "select-previous" : "open-and-select";
    case "Enter":
    case "NumpadEnter":
      if (opened && selectedIndex !== noOption) return "click-selected";
      return targetType === "button" ? "open" : undefined;
    case "Space":
      return targetType === "button" && !isTyping ? "toggle" : undefined;
    default:
      return undefined;
  }
}
