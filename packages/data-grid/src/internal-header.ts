import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridHeader } from "#/src/types.ts";

export type HeaderInPlace<Data extends RowData> = {
  readonly header: DataGridHeader<Data>;
  readonly key: string;
};

const ariaSortOf = { asc: "ascending", desc: "descending", none: "none" } as const;

function isGroup<Data extends RowData>(header: DataGridHeader<Data>): boolean {
  return header.subHeaders.length > 0;
}

export function headersInPlace<Data extends RowData>(
  headers: readonly DataGridHeader<Data>[],
): HeaderInPlace<Data>[] {
  const places = new Map<string, number>();
  return headers.map((header) => {
    const place = places.get(header.column.id) ?? 0;
    places.set(header.column.id, place + 1);
    return { header, key: `${place}_${header.column.id}` };
  });
}

export function sortOf<Data extends RowData>(
  header: DataGridHeader<Data>,
): keyof typeof ariaSortOf | undefined {
  if (header.isPlaceholder || isGroup(header) || !header.column.getCanSort()) return undefined;
  return header.column.getIsSorted() || "none";
}

export function headerAttributes<Data extends RowData>(header: DataGridHeader<Data>) {
  const sort = sortOf(header);
  return {
    "aria-sort": sort && ariaSortOf[sort],
    "data-align": header.column.columnDef.meta?.align,
    "data-column-id": isGroup(header) || header.isPlaceholder ? undefined : header.column.id,
    "data-header-group": isGroup(header) && !header.isPlaceholder ? "" : undefined,
    "data-placeholder": header.isPlaceholder ? "" : undefined,
    "data-resizing": !header.isPlaceholder && header.column.getIsResizing() ? "" : undefined,
    "data-sort-asc": sort === "asc" ? "" : undefined,
    "data-sort-desc": sort === "desc" ? "" : undefined,
    "data-sortable": sort && "",
    "data-utility": utilityOf(header.column),
  };
}
