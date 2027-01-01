export type Held<Value> = Value | readonly Value[] | null | undefined;

export const isList = <Value>(held: Held<Value>): held is readonly Value[] => Array.isArray(held);

export function listOf<Value>(held: Held<Value>): readonly Value[] | undefined {
  if (held === undefined) return undefined;
  if (isList(held)) return held;
  return held === null ? [] : [held];
}
