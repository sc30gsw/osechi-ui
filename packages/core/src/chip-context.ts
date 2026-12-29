import { createContext, useContext } from "solid-js";
import type { ChipValue } from "#/src/chip-types.ts";

type ChipGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly multiple: () => boolean;
  readonly name: () => string | undefined;
  readonly press: (value: ChipValue) => void;
};

export const ChipGroupContext = createContext<ChipGroupContextValue | null>(null);

export const useChipGroup = () => useContext(ChipGroupContext);
