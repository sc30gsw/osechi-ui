import { removeStorage } from "#/src/internal-storage.ts";
import type { StorageRemoveOptions } from "#/src/types.ts";

/**
 * Removes one entry of `localStorage` now, with no hook. Every `createLocalStorage` on the key shows
 * its `defaultValue`, as if another hook had removed the value, so a hook with `sync` off keeps its
 * own. It does nothing on the server.
 *
 * ```ts
 * const signOut = () => removeLocalStorageValue({ key: "user" });
 * ```
 */
export function removeLocalStorageValue(options: StorageRemoveOptions): void {
  removeStorage("localStorage", options);
}
