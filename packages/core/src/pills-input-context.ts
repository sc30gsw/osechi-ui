import { createContext, useContext } from "solid-js";
import type { PillSize } from "#/src/pill-sizes.ts";

type PillsInputContextValue = {
  readonly size: () => PillSize | null | undefined;
  readonly isFilled: () => boolean;
  readonly isDisabled: () => boolean;
  readonly isInvalid: () => boolean;
  /** Joins the fields a press on the frame focuses the first of, and gives what takes it out again. */
  readonly join: (field: HTMLInputElement) => () => void;
};

export const PillsInputContext = createContext<PillsInputContextValue | null>(null);

export function usePillsInput(): PillsInputContextValue | null {
  return useContext(PillsInputContext);
}
