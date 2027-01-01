import { keyAfter, type ListOperation, type Places } from "#/src/internal-lists.ts";

export type Follow = (key: string) => string | undefined;

export function followRows(path: string, operation: ListOperation, length: number): Follow {
  return (key) => keyAfter(key, path, operation, length);
}

export function placesOf(keys: Iterable<string>, follow: Follow): Places {
  const places = new Map<string, string>();
  for (const key of keys) {
    const at = follow(key);
    if (at !== undefined) places.set(key, at);
  }
  return places;
}
