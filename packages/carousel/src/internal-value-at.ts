export const valueAt = <Value>(table: Readonly<Partial<Record<string, Value>>>, key: string) =>
  Object.hasOwn(table, key) ? table[key] : undefined;
