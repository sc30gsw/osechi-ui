export type GroupRules = {
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly maxSelectedValues: number | undefined;
};

function isFull<Value>(
  values: readonly Value[],
  item: Value,
  { maxSelectedValues }: Pick<GroupRules, "maxSelectedValues">,
): boolean {
  if (!maxSelectedValues || values.includes(item)) return false;
  return values.length >= maxSelectedValues;
}

export function isLocked<Value>(
  values: readonly Value[],
  item: Value,
  rules: Pick<GroupRules, "disabled" | "maxSelectedValues">,
): boolean {
  return rules.disabled || isFull(values, item, rules);
}

export function valuesAfter<Value>(
  values: readonly Value[],
  item: Value,
  rules: Pick<GroupRules, "readOnly" | "maxSelectedValues">,
): readonly Value[] {
  if (rules.readOnly || isFull(values, item, rules)) return values;
  return values.includes(item) ? values.filter((each) => each !== item) : [...values, item];
}
