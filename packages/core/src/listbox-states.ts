type ListboxLimits<Value> = {
  readonly isShown: (value: Value) => boolean;
  readonly most: number;
};

export function isOverTheMost<Value>(held: readonly Value[], value: Value, most: number): boolean {
  return held.length >= most && !held.includes(value);
}

export function valuesOnceAsked<Value>(
  held: readonly Value[],
  asked: readonly Value[],
  { isShown, most }: ListboxLimits<Value>,
): readonly Value[] {
  const kept = held.filter((value) => !isShown(value) || asked.includes(value));
  const added = asked.filter((value) => !held.includes(value));
  return [...kept, ...added.slice(0, Math.max(0, most - kept.length))];
}
