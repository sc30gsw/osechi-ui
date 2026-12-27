import { NotReadyError, untrack } from "solid-js";

export function ifLoaded<T>(read: () => T): T | undefined {
  try {
    return untrack(read);
  } catch (error) {
    if (error instanceof NotReadyError) return undefined;
    throw error;
  }
}
