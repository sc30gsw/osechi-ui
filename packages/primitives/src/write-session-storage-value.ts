import { writeStorage } from "#/src/internal-storage.ts";
import type { StorageWriteOptions } from "#/src/types.ts";

/**
 * Stores one value in `sessionStorage` now, with no hook. Every `createSessionStorage` on the key shows
 * it, unless its `sync` is `false`. Where the browser refuses the storage, those hooks show it all
 * the same. It does nothing on the server.
 *
 * ```ts
 * const signIn = (user: string) => writeSessionStorageValue({ key: "user", value: user });
 * ```
 */
export function writeSessionStorageValue<T>(options: StorageWriteOptions<T>): void {
  writeStorage("sessionStorage", options);
}
