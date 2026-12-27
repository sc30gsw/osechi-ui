import { createContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import type { ContainerQueries } from "#/src/query-container.ts";
import { contextOf } from "#/src/parent-context.ts";

type GridContextValue = {
  columns: () => number;
  grow: () => boolean;
  queries: () => ContainerQueries | undefined;
  col: CarriedStyling;
};

export const GridContext = createContext<GridContextValue | null>(null);

export const useGrid = contextOf(GridContext, "Grid");
