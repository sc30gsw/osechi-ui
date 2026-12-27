import { removeStorage } from "#/src/internal-storage.ts";
import type { StorageRemoveOptions } from "#/src/types.ts";

/**
 * Removes one entry of `sessionStorage` now, with no hook. Every `createSessionStorage` on the key shows
 * its `defaultValue`, as if another hook had removed the value, so a hook with `sync` off keeps its
 * own. It does nothing on the server.
 *
 * ```ts
 * const signOut = () => removeSessionStorageValue({ key: "user" });
 * ```
 */
export function removeSessionStorageValue(options: StorageRemoveOptions): void {
  removeStorage("sessionStorage", options);
}
