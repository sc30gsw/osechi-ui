import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";

type ListboxKeys<Value extends ComboboxOptionValue> = {
  readonly keyOf: (value: Value) => string;
  readonly valueOf: (key: string) => Value | undefined;
};

export function listboxKeys<Value extends ComboboxOptionValue>(
  values: Iterable<Value>,
): ListboxKeys<Value> {
  const byKey = new Map<string, Value>();
  const byValue = new Map<Value, string>();
  for (const value of values) {
    if (byValue.has(value)) continue;
    const text = String(value);
    const key = byKey.has(text) ? `${typeof value}:${text}` : text;
    byKey.set(key, value);
    byValue.set(value, key);
  }
  return {
    keyOf: (value) => byValue.get(value) ?? `${typeof value}:${String(value)}`,
    valueOf: (key) => byKey.get(key),
  };
}
