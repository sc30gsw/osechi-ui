export type ValuesOnceSubmitted<Value> = {
  readonly values: readonly Value[];
  readonly change: "added" | "removed" | "refused";
};

export function valuesOnceSubmitted<Value>(
  held: readonly Value[],
  submitted: Value,
  most: number,
): ValuesOnceSubmitted<Value> {
  if (held.includes(submitted)) {
    return { values: held.filter((each) => each !== submitted), change: "removed" };
  }
  if (held.length >= most) return { values: held, change: "refused" };
  return { values: [...held, submitted], change: "added" };
}

export function indexToErase<Value>(
  held: readonly Value[],
  isKept: (value: Value) => boolean,
): number {
  return held.findLastIndex((each) => !isKept(each));
}

export function onceMoved<Item>(items: readonly Item[], from: number, to: number): readonly Item[] {
  const moved = items.filter((_, index) => index !== from);
  return [...moved.slice(0, to), ...items.slice(from, from + 1), ...moved.slice(to)];
}

export function placeOnceDropped(from: number, over: number, side: "before" | "after"): number {
  const gap = side === "before" ? over : over + 1;
  return gap > from ? gap - 1 : gap;
}
