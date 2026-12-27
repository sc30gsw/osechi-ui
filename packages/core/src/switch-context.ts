import { createContext, useContext } from "solid-js";
import type { SwitchSize, SwitchValue } from "#/src/switch-types.ts";

type SwitchGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly locks: (value: unknown) => boolean;
  readonly press: (value: SwitchValue) => void;
  readonly size: () => SwitchSize | null | undefined;
};

export const SwitchGroupContext = createContext<SwitchGroupContextValue | null>(null);

export const useSwitchGroup = () => useContext(SwitchGroupContext);
