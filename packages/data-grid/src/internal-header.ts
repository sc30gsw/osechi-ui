import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridHeader } from "#/src/types.ts";

export function isGroup<Data extends RowData>(header: DataGridHeader<Data>): boolean {
  return header.subHeaders.length > 0;
}

export function headerKey<Data extends RowData>(header: DataGridHeader<Data>): string {
  const places = header.headerGroup?.headers.filter(({ column }) => column.id === header.column.id);
  return `${places?.indexOf(header)}_${header.column.id}`;
}

export function headerAttributes<Data extends RowData>(header: DataGridHeader<Data>) {
  return {
    "data-align": header.column.columnDef.meta?.align,
    "data-column-id": isGroup(header) || header.isPlaceholder ? undefined : header.column.id,
    "data-header-group": isGroup(header) && !header.isPlaceholder ? "" : undefined,
    "data-placeholder": header.isPlaceholder ? "" : undefined,
  };
}
