import { readStorage } from "#/src/internal-storage.ts";
import type { ReadOnce, StorageReadOptions } from "#/src/types.ts";

/**
 * Reads one value of `sessionStorage` now, with no hook: the stored value, or `defaultValue` where there
 * is none, where the browser refuses the storage, and on the server. It follows no later change.
 * Read during a component's first render it differs from what the server rendered, so show the
 * value through `createSessionStorage` instead.
 *
 * ```ts
 * const draft = readSessionStorageValue({ key: "draft", defaultValue: "" });
 * ```
 */
export function readSessionStorageValue<T = string>(
  options: StorageReadOptions<T> & { defaultValue: ReadOnce<T> },
): T;
export function readSessionStorageValue<T = string>(options: StorageReadOptions<T>): T | undefined;
export function readSessionStorageValue<T = string>(options: StorageReadOptions<T>): T | undefined {
  return readStorage("sessionStorage", options);
}
