export type RadioCardState = { readonly checked: boolean; readonly disabled: boolean };

export function valueAsked<Value>(
  pressed: Value,
  { readOnly }: { readonly readOnly: boolean },
): Value | undefined {
  return readOnly ? undefined : pressed;
}

export function tabStopOf<Card extends RadioCardState>(cards: readonly Card[]): Card | undefined {
  const enabled = cards.filter(({ disabled }) => !disabled);
  return enabled.find(({ checked }) => checked) ?? enabled[0];
}
