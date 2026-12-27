import { writeStorage } from "#/src/internal-storage.ts";
import type { StorageWriteOptions } from "#/src/types.ts";

/**
 * Stores one value in `localStorage` now, with no hook. Every `createLocalStorage` on the key shows
 * it, unless its `sync` is `false`. Where the browser refuses the storage, those hooks show it all
 * the same. It does nothing on the server.
 *
 * ```ts
 * const signIn = (user: string) => writeLocalStorageValue({ key: "user", value: user });
 * ```
 */
export function writeLocalStorageValue<T>(options: StorageWriteOptions<T>): void {
  writeStorage("localStorage", options);
}
