import type { JSX } from "@solidjs/web";
import { createContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

type ListContextValue = {
  center: () => boolean | undefined;
  hasIcon: () => boolean;
  icon: () => JSX.Element;
  item: CarriedStyling;
};

export const ListContext = createContext<ListContextValue | null>(null);

export const useList = requiredContext(ListContext, "List");
