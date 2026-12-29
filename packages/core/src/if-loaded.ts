import { NotReadyError, untrack } from "solid-js";

export const isStillLoading = (error: unknown): boolean => error instanceof NotReadyError;

export function ifLoaded<T>(read: () => T): T | undefined {
  try {
    return untrack(read);
  } catch (error) {
    if (isStillLoading(error)) return undefined;
    throw error;
  }
}
