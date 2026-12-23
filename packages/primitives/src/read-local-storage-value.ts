import { readStorage } from "#/src/internal-storage.ts";
import type { ReadOnce, StorageReadOptions } from "#/src/types.ts";

/**
 * Reads one value of `localStorage` now, with no hook: the stored value, or `defaultValue` where there
 * is none, where the browser refuses the storage, and on the server. It follows no later change.
 * Read during a component's first render it differs from what the server rendered, so show the
 * value through `createLocalStorage` instead.
 *
 * ```ts
 * const draft = readLocalStorageValue({ key: "draft", defaultValue: "" });
 * ```
 */
export function readLocalStorageValue<T = string>(
  options: StorageReadOptions<T> & { defaultValue: ReadOnce<T> },
): T;
export function readLocalStorageValue<T = string>(options: StorageReadOptions<T>): T | undefined;
export function readLocalStorageValue<T = string>(options: StorageReadOptions<T>): T | undefined {
  return readStorage("localStorage", options);
}
