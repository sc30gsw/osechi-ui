import { type Accessor, NotReadyError, untrack } from "solid-js";
import type { MaybeAccessor, ReadOnce } from "#/src/types.ts";

export function access<T>(value: MaybeAccessor<T>): T {
  return typeof value === "function" ? (value as Accessor<T>)() : value;
}

export function accessUntracked<T>(value: MaybeAccessor<T> | ReadOnce<T>): T {
  return untrack(() => access(value));
}

export function optionIfLoaded<T>(read: () => MaybeAccessor<T>): T | undefined {
  try {
    return untrack(() => access(read()));
  } catch (error) {
    if (error instanceof NotReadyError) return undefined;
    throw error;
  }
}

export function undoneIfItThrows<T>(run: () => T, undo: () => void): T {
  const state = { returned: false };
  try {
    const result = run();
    state.returned = true;
    return result;
  } finally {
    if (!state.returned) undo();
  }
}

export function optionOrLast<T>(read: () => MaybeAccessor<T>, last: Accessor<T>): T | undefined {
  try {
    return untrack(() => access(read()));
  } catch {
    return optionIfLoaded(() => last);
  }
}
