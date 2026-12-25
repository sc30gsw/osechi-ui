import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { PopoverBase } from "#/src/popover-base.ts";

export type PopoverPart = "dropdown" | "arrow" | "overlay";

type PopoverContextValue = PopoverBase & { readonly carried: Carrier<PopoverPart> };

export const PopoverContext = createContext<PopoverContextValue | null>(null);

export function usePopover(part: string): PopoverContextValue {
  const context = useContext(PopoverContext);
  if (context === null) throw new Error(`${part} must be rendered inside Popover.`);
  return context;
}
