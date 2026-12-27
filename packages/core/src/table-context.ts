import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";

export type TableStripes = "odd" | "even";

export type TableCaptionSide = "top" | "bottom";

export const tableParts = ["thead", "tbody", "tfoot", "tr", "th", "td", "caption"] as const;

export type TablePart = (typeof tableParts)[number];

type TableContextValue = {
  captionSide: () => TableCaptionSide | undefined;
  highlightOnHover: () => boolean | undefined;
  stickyHeader: () => boolean | undefined;
  striped: () => TableStripes | undefined;
  withColumnBorders: () => boolean | undefined;
  withRowBorders: () => boolean | undefined;
  carried: Carrier<TablePart>;
};

export const TableContext = createContext<TableContextValue | null>(null);

export function useTable(part: string): TableContextValue {
  const table = useContext(TableContext);
  if (table === null) throw new Error(`${part} must be rendered inside Table.`);
  return table;
}
