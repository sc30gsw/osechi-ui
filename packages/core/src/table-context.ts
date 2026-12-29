import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type TableStripes = "odd" | "even";

export type TableCaptionSide = "top" | "bottom";

export type TablePart = "thead" | "tbody" | "tfoot" | "tr" | "th" | "td" | "caption";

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

export const useTable = requiredContext(TableContext, "Table");
