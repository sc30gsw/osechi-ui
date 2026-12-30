import { createContext, useContext } from "solid-js";
import type { PillSize } from "#/src/pill-sizes.ts";

type PillGroupContextValue = {
  readonly size: () => PillSize | null | undefined;
  readonly disabled: () => boolean;
  readonly wraps: () => boolean;
};

export const PillGroupContext = createContext<PillGroupContextValue | null>(null);

export function usePillGroup(): PillGroupContextValue | null {
  return useContext(PillGroupContext);
}
