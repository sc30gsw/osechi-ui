export type PinFocus = { readonly now: number; readonly last: number };

const nowhere = -1;

export const neverFocused: PinFocus = { now: nowhere, last: nowhere };

export function focusMoved(focus: PinFocus, to: number): PinFocus {
  return { now: to, last: to === nowhere ? focus.last : to };
}

export function focusWithin(focus: PinFocus, length: number): PinFocus {
  return focus.now < length ? focus : focusMoved(focus, nowhere);
}

export function cellAfter({ last }: PinFocus): number {
  return last + 1;
}

export function cellBefore({ last }: PinFocus, length: number): number {
  return (last === nowhere ? length : Math.min(last, length)) - 1;
}
