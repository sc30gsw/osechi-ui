import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridColumnDef } from "#/src/types.ts";

const utilities = { __select__: "select", __rowNumber__: "rowNumber" } as const;

const widths = {
  select: "var(--data-grid-select-width)",
  rowNumber: "var(--data-grid-row-number-width)",
} as const satisfies Record<UtilityColumn, string>;

type UtilityId = keyof typeof utilities;

export type UtilityColumn = (typeof utilities)[UtilityId];

function isUtilityId(id: string): id is UtilityId {
  return Object.hasOwn(utilities, id);
}

export function utilityOf({ id }: { readonly id: string }): UtilityColumn | undefined {
  return isUtilityId(id) ? utilities[id] : undefined;
}

type SizedColumn = { readonly id: string; readonly getSize: () => number };

export function widthOf(column: SizedColumn): string {
  const utility = utilityOf(column);
  return utility === undefined ? `${column.getSize()}px` : widths[utility];
}

export function widthOfAll(columns: readonly SizedColumn[]): string {
  return `calc(${columns.map(widthOf).join(" + ")})`;
}

export function utilityColumns<Data extends RowData>(
  shown: Readonly<Record<UtilityColumn, boolean>>,
): DataGridColumnDef<Data>[] {
  return Object.entries(utilities)
    .filter(([, name]) => shown[name])
    .map(([id]) => ({ id, enableHiding: false, enablePinning: false, enableSorting: false }));
}
