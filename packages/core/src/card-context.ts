import { createContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import { contextOf } from "#/src/parent-context.ts";

export type CardOrientation = "horizontal" | "vertical";

type CardContextValue = {
  orientation: () => CardOrientation;
  section: CarriedStyling;
};

export const CardContext = createContext<CardContextValue | null>(null);

export const useCard = contextOf(CardContext, "Card");
