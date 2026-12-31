import {
  createDataGrid,
  createDataGridColumnHelper,
  type DataGridColumnDef,
  type DataGridStore,
} from "@osechi/data-grid";

type Part = { id: string; name: string; size: { width: number } };

const column = createDataGridColumnHelper<Part>();

export const columns = [
  column.accessor("name", { header: "Name", cell: (info) => info.getValue().toUpperCase() }),
  column.accessor("size.width", { header: "Width", cell: (info) => info.getValue().toFixed(1) }),
  column.accessor((part) => part.name.length, { id: "letters", meta: { label: "Letters" } }),
];

export const written: DataGridColumnDef<Part>[] = [{ accessorKey: "name" }, ...columns];

export const partsGrid = (data: () => readonly Part[]): DataGridStore<Part> =>
  createDataGrid({ data, columns, getRowId: (part) => part.id });
