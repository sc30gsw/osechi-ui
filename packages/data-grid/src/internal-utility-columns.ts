import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridColumnDef } from "#/src/types.ts";

const utilities = {
  __reorder__: "reorder",
  __select__: "select",
  __expand__: "expand",
  __rowNumber__: "rowNumber",
} as const;

const widths = {
  reorder: { px: 28, variable: "--data-grid-select-width" },
  select: { px: 28, variable: "--data-grid-select-width" },
  expand: { px: 28, variable: "--data-grid-select-width" },
  rowNumber: { px: 36, variable: "--data-grid-row-number-width" },
} as const satisfies Record<UtilityColumn, { readonly px: number; readonly variable: string }>;

type UtilityId = keyof typeof utilities;

export type UtilityColumn = (typeof utilities)[UtilityId];

function isUtilityId(id: string): id is UtilityId {
  return Object.hasOwn(utilities, id);
}

export function utilityOf(column: { readonly id: string }): UtilityColumn | undefined {
  return isUtilityId(column.id) ? utilities[column.id] : undefined;
}

type SizedColumn = { readonly id: string; readonly getSize: () => number };

export function widthOf(column: SizedColumn): string {
  const utility = utilityOf(column);
  if (utility === undefined) return `${column.getSize()}px`;
  const { px, variable } = widths[utility];
  return `var(${variable}, ${px / 16}rem)`;
}

export function widthOfAll(columns: readonly SizedColumn[]): string {
  return `calc(${["0px", ...columns.map(widthOf)].join(" + ")})`;
}

export function utilityColumns<Data extends RowData>(
  shown: Readonly<Record<UtilityColumn, boolean>>,
): DataGridColumnDef<Data>[] {
  return Object.entries(utilities)
    .filter(([, name]) => shown[name])
    .map(([id, name]) => ({
      id,
      enableHiding: false,
      enablePinning: false,
      enableResizing: false,
      enableSorting: false,
      size: widths[name].px,
    }));
}
