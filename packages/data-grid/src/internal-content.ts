import type { JSX } from "@solidjs/web";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridCell, DataGridHeader } from "#/src/types.ts";

type Template = JSX.Element | ((context: never) => JSX.Element);

function contentOf<Context extends object>(template: Template, context: Context): JSX.Element {
  return typeof template === "function"
    ? (template as (context: Context) => JSX.Element)(context)
    : template;
}

export function cellContent<Data extends RowData>(cell: () => DataGridCell<Data>): JSX.Element {
  const context = {
    getValue: () => cell().getValue(),
    renderValue: () => cell().renderValue(),
    get cell() {
      return cell();
    },
    get column() {
      return cell().column;
    },
    get row() {
      return cell().row;
    },
    get table() {
      return cell().table;
    },
  };
  return contentOf(cell().column.columnDef.cell, context);
}

export function headerContent<Data extends RowData>(header: DataGridHeader<Data>): JSX.Element {
  return header.isPlaceholder
    ? undefined
    : contentOf(header.column.columnDef.header, header.getContext());
}

export function isGroup<Data extends RowData>(header: DataGridHeader<Data>): boolean {
  return header.subHeaders.length > 0;
}

export function headerAttributes<Data extends RowData>(header: DataGridHeader<Data>) {
  return {
    "data-align": header.column.columnDef.meta?.align,
    "data-column-id": isGroup(header) || header.isPlaceholder ? undefined : header.column.id,
    "data-header-group": isGroup(header) && !header.isPlaceholder ? "" : undefined,
    "data-placeholder": header.isPlaceholder ? "" : undefined,
  };
}
