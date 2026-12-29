import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridCell, DataGridHeader } from "#/src/types.ts";

type Template = JSX.Element | ((context: never) => JSX.Element);

type CellContentProps<Data extends RowData> = { readonly cell: DataGridCell<Data> };

type HeaderContentProps<Data extends RowData> = { readonly header: DataGridHeader<Data> };

function contentOf<Context extends object>(template: Template, context: Context): JSX.Element {
  return typeof template === "function"
    ? (template as (context: Context) => JSX.Element)(context)
    : template;
}

export function CellContent<Data extends RowData>(props: CellContentProps<Data>): JSX.Element {
  const template = createMemo(() => props.cell.column.columnDef.cell);
  const context = {
    getValue: () => props.cell.getValue(),
    renderValue: () => props.cell.renderValue(),
    get cell() {
      return props.cell;
    },
    get column() {
      return props.cell.column;
    },
    get row() {
      return props.cell.row;
    },
    get table() {
      return props.cell.table;
    },
  };
  return <>{contentOf(template(), context)}</>;
}

export function HeaderContent<Data extends RowData>(props: HeaderContentProps<Data>): JSX.Element {
  const template = createMemo(() =>
    props.header.isPlaceholder ? undefined : props.header.column.columnDef.header,
  );
  const context = {
    get column() {
      return props.header.column;
    },
    get header() {
      return props.header;
    },
    get table() {
      return props.header.getContext().table;
    },
  };
  return <>{contentOf(template(), context)}</>;
}
