import { createContext, onCleanup, useContext } from "solid-js";
import type { CloseGuard } from "#/src/close-guards.ts";

export type CloseGuardContextValue = {
  readonly guard: (allows: CloseGuard) => () => void;
  readonly requestClose: () => void;
};

export const CloseGuardContext = createContext<CloseGuardContextValue | null>(null);

export function createCloseGuard(allows?: CloseGuard): () => void {
  const layer = useContext(CloseGuardContext);
  if (layer === null) return () => {};
  if (allows !== undefined) onCleanup(layer.guard(allows));
  return layer.requestClose;
}
