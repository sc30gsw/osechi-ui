import { createContext, useContext } from "solid-js";
import type { PillSize } from "#/src/pill-sizes.ts";

export type PillStylesContext = {
  /** On a `Pill`, its own size or its `Pill.Group`'s. On a `Pill.Group`, the named size of the `PillsInput` around it, or its own. `undefined` when these give none. */
  readonly size: PillSize | undefined;
  /** Whether it is inside a `PillsInput`. */
  readonly withinInput: boolean;
};

type PillGroupContextValue = {
  readonly size: () => PillSize | null | undefined;
  readonly disabled: () => boolean;
  readonly wraps: () => boolean;
};

export const PillGroupContext = createContext<PillGroupContextValue | null>(null);

export function usePillGroup(): PillGroupContextValue | null {
  return useContext(PillGroupContext);
}
