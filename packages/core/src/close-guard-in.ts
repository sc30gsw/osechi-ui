import { type Context, onCleanup, useContext } from "solid-js";
import type { CloseGuard } from "#/src/close-guards.ts";

export type GuardedLayer = {
  readonly guard: (allows: CloseGuard) => () => void;
  readonly requestClose: () => void;
};

type Guarded = { readonly closeGuard: GuardedLayer };

export const closeGuardIn =
  <Layer extends Guarded>(context: Context<Layer | null>) =>
  (allows?: CloseGuard): (() => void) => {
    const layer = useContext(context)?.closeGuard;
    if (layer === undefined) return () => {};
    if (allows !== undefined) onCleanup(layer.guard(allows));
    return layer.requestClose;
  };
