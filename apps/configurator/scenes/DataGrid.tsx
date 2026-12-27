import { createDataGridColumnHelper, DataGrid, type DataGridProps } from "@osechi/data-grid";

type Element = { symbol: string; name: string; mass: number };

const column = createDataGridColumnHelper<Element>();

const columns = column.columns([
  column.accessor("symbol", { header: "Symbol", size: 90 }),
  column.accessor("name", { header: "Name", size: 160 }),
  column.accessor("mass", { header: "Mass", size: 110, meta: { align: "end" } }),
]);

const elements: readonly Element[] = [
  { symbol: "C", name: "Carbon", mass: 12.011 },
  { symbol: "N", name: "Nitrogen", mass: 14.007 },
  { symbol: "Y", name: "Yttrium", mass: 88.906 },
  { symbol: "Ba", name: "Barium", mass: 137.33 },
];

export function Demo(props: Omit<DataGridProps<Element>, "columns" | "data" | "store">) {
  return <DataGrid<Element> {...props} data={elements} columns={columns} />;
}
