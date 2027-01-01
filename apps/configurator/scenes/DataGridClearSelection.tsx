import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridClearSelectionProps,
} from "@osechi/data-grid";

type Fruit = { id: string; name: string };

const column = createDataGridColumnHelper<Fruit>();

const columns = column.columns([column.accessor("name", { header: "Fruit", size: 160 })]);

const fruits: readonly Fruit[] = [
  { id: "apple", name: "Apple" },
  { id: "banana", name: "Banana" },
  { id: "cherry", name: "Cherry" },
];

export function Demo(props: DataGridClearSelectionProps) {
  const store = createDataGrid<Fruit>({
    data: fruits,
    columns,
    getRowId: (fruit) => fruit.id,
    withRowSelection: true,
    tableOptions: { initialState: { rowSelection: { apple: true, banana: true } } },
  });
  return (
    <DataGrid<Fruit> store={store} w="100%">
      <DataGrid.Toolbar>
        <DataGrid.ClearSelection {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
