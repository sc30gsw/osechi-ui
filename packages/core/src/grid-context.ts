import { createContext, useContext } from "solid-js";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import type { ContainerQueries } from "#/src/query-container.ts";

type GridContextValue = {
  columns: () => number;
  grow: () => boolean;
  queries: () => ContainerQueries | undefined;
  col: CarriedStyling;
};

export const GridContext = createContext<GridContextValue | null>(null);

export function useGrid(): GridContextValue {
  const grid = useContext(GridContext);
  if (grid === null) throw new Error("GridCol must be rendered inside Grid.");
  return grid;
}
