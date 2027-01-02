import {
  createDebouncedCallback,
  createWindowEvent,
  readLocalStorageValue,
  writeLocalStorageValue,
} from "@osechi/primitives";

type LateSave<Value> = { readonly soon: (value: Value) => void; readonly now: () => void };

/** Runs `save` with the last value once none has come for `delay` milliseconds, and at once when the owner or the page goes away. */
export function createLateSave<Value>(
  save: (value: Value) => void,
  delay: number,
): LateSave<Value> {
  const later = createDebouncedCallback(save, { delay, flushOnUnmount: true });
  createWindowEvent("pagehide", later.flush);
  return { soon: later, now: later.flush };
}

/** What `localStorage` holds under `key`, read as JSON. */
export const readStored = (key: string): unknown => readLocalStorageValue<unknown>({ key });

/** Writes `value` to `localStorage` under `key` as JSON. */
export const writeStored = (key: string, value: object): void => {
  writeLocalStorageValue({ key, value });
};
