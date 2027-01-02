import type { ComponentProps } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { RowOrder } from "#/src/internal-row-order.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridCell, DataGridRow, DataGridRowProps } from "#/src/types.ts";

export type Grid<Data extends RowData, Props = object> = {
  readonly expandsRows: () => boolean;
  readonly props: Props;
  readonly order: RowOrder<Data>;
  readonly rows: Accessor<readonly DataGridRow<Data>[]>;
};

export type GridParts<Data extends RowData> = {
  readonly row?: (
    row: Accessor<DataGridRow<Data>>,
  ) => Omit<DataGridRowProps, "class" | "style"> & Pick<ComponentProps<"tr">, "ref">;
  readonly cell?: (
    cell: Accessor<DataGridCell<Data>>,
  ) => Omit<ComponentProps<"td">, "children" | "class" | "ref" | "style">;
};
