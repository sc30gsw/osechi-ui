import { useContext } from "solid-js";
import { ModalsContext } from "#/src/internal-context.ts";
import type { ModalsContextValue } from "#/src/types.ts";

/**
 * The functions that open, change and close modals, and the modals that are open, of the nearest
 * `ModalsProvider`. Throws outside one.
 */
export function createModals(): ModalsContextValue {
  const context = useContext(ModalsContext);
  if (context === null) {
    throw new Error(
      "[@osechi/modals] createModals was called outside of ModalsProvider. Wrap your app in ModalsProvider.",
    );
  }
  return context;
}
