import { createContext, useContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";

export type CardOrientation = "horizontal" | "vertical";

type CardContextValue = {
  orientation: () => CardOrientation;
  section: CarriedStyling;
};

export const CardContext = createContext<CardContextValue | null>(null);

export function useCard(): CardContextValue {
  const card = useContext(CardContext);
  if (card === null) throw new Error("Card.Section must be rendered inside Card.");
  return card;
}
