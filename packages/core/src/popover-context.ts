import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { PopoverBase } from "#/src/popover-base.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type PopoverPart = "dropdown" | "arrow" | "overlay";

type PopoverContextValue = PopoverBase & { readonly carried: Carrier<PopoverPart> };

export const PopoverContext = createContext<PopoverContextValue | null>(null);

export const usePopover = requiredContext(PopoverContext, "Popover");
