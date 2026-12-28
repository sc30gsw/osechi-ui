import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridColumnDef, DataGridSize } from "#/src/types.ts";

const widths = {
  select: { xs: 24, sm: 28, md: 32, lg: 36, xl: 40 },
  rowNumber: { xs: 32, sm: 36, md: 40, lg: 44, xl: 48 },
} as const satisfies Record<string, Record<DataGridSize, number>>;

export type UtilityColumn = keyof typeof widths;

const names = ["select", "rowNumber"] as const satisfies readonly UtilityColumn[];

function idOf(name: UtilityColumn): string {
  return `__${name}__`;
}

export function utilityOf({ id }: { readonly id: string }): UtilityColumn | undefined {
  return names.find((name) => id === idOf(name));
}

export function widthOf(
  column: { readonly id: string; readonly getSize: () => number },
  size: DataGridSize,
): number {
  const utility = utilityOf(column);
  return utility === undefined ? column.getSize() : widths[utility][size];
}

export function utilityColumns<Data extends RowData>(
  shown: Readonly<Record<UtilityColumn, boolean>>,
  size: DataGridSize,
): DataGridColumnDef<Data>[] {
  return names
    .filter((name) => shown[name])
    .map((name) => ({
      id: idOf(name),
      enableHiding: false,
      enablePinning: false,
      enableSorting: false,
      size: widths[name][size],
    }));
}
