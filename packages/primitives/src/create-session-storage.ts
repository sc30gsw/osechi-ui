import { createStorage } from "#/src/internal-storage.ts";
import type { ReadAtReset, StorageOptions, StorageReturn } from "#/src/types.ts";

/**
 * A value kept in `sessionStorage`, which lasts as long as the tab. It works as
 * `createLocalStorage` does, but no other tab shares it. Only hooks on the page and in its frames
 * of the same origin follow each other.
 *
 * ```tsx
 * const [step, setStep] = createSessionStorage({ key: "checkout-step", defaultValue: 1 });
 * return <button onClick={() => setStep((current) => current + 1)}>Step {step()}</button>;
 * ```
 */
export function createSessionStorage<T = string>(
  options: StorageOptions<T> & { defaultValue: ReadAtReset<T> },
): StorageReturn<T>;
export function createSessionStorage<T = string>(
  options: StorageOptions<T>,
): StorageReturn<T | undefined>;
export function createSessionStorage<T = string>(
  options: StorageOptions<T>,
): StorageReturn<T | undefined> {
  return createStorage("sessionStorage", options);
}
