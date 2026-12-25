import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";

type ListContextValue = {
  center: () => boolean | undefined;
  hasIcon: () => boolean;
  icon: () => JSX.Element;
  item: CarriedStyling;
};

export const ListContext = createContext<ListContextValue | null>(null);

export function useList(): ListContextValue {
  const list = useContext(ListContext);
  if (list === null) throw new Error("List.Item must be rendered inside List.");
  return list;
}
