import { createStorage } from "#/src/internal-storage.ts";
import type { ReadAtReset, StorageOptions, StorageReturn } from "#/src/types.ts";

/**
 * A value kept in `localStorage`, with a function that sets it and one that removes it. Every hook
 * on one key shows the same value, in this tab and in every other tab of the origin, unless
 * `sync` is `false`.
 *
 * Its loading value is `defaultValue`, so the server's markup and the page as it hydrates agree,
 * and the stored value shows right after. The hook then reads the storage again and stores a
 * default where there is still no entry.
 *
 * `setValue` takes a value, or a function of the previous one, stores it and shows it. Setting
 * `undefined` stores `defaultValue`, or removes the entry where there is none. `removeValue`
 * removes the entry and shows `defaultValue`, which is not stored again until the hook next starts
 * or its key changes. Where the browser refuses the storage, as with cookies blocked or a full
 * quota, the value still changes for every hook of the page. It is lost with the page, and when
 * another hook on the key starts, which puts every hook back to what the storage holds or to its
 * default.
 *
 * Neither function does anything during the server render, nor once the owner is disposed. While
 * the page hydrates they act from the first run of an effect created after this hook.
 *
 * ```tsx
 * const [name, setName, forgetName] = createLocalStorage({ key: "name", defaultValue: "" });
 * return <input value={name()} onInput={(event) => setName(event.currentTarget.value)} />;
 * ```
 */
export function createLocalStorage<T = string>(
  options: StorageOptions<T> & { defaultValue: ReadAtReset<T> },
): StorageReturn<T>;
export function createLocalStorage<T = string>(
  options: StorageOptions<T>,
): StorageReturn<T | undefined>;
export function createLocalStorage<T = string>(
  options: StorageOptions<T>,
): StorageReturn<T | undefined> {
  return createStorage("localStorage", options);
}
