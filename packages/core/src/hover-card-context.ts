import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type HoverCardPart = "dropdown" | "arrow" | "overlay";

type HoverCardContextValue = {
  readonly describes: () => boolean;
  readonly carried: Carrier<HoverCardPart>;
};

export const HoverCardContext = createContext<HoverCardContextValue | null>(null);

export const useHoverCard = requiredContext(HoverCardContext, "HoverCard");
