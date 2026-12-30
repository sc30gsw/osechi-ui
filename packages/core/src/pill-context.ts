import { createContext, useContext } from "solid-js";
import type { PillSize } from "#/src/pill-sizes.ts";

export type PillStylesContext = {
  /** The size it takes: its own, or the one of the `Pill.Group` or the `PillsInput` around it, and `undefined` when none gives one. */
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
