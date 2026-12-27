import { createContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import type { ContainerQueries } from "#/src/query-container.ts";
import { requiredContext } from "#/src/parent-context.ts";

type GridContextValue = {
  columns: () => number;
  grow: () => boolean;
  queries: () => ContainerQueries | undefined;
  col: CarriedStyling;
};

export const GridContext = createContext<GridContextValue | null>(null);

export const useGrid = requiredContext(GridContext, "Grid");
