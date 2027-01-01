import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridSelectionBarProps,
} from "@osechi/data-grid";

type Fruit = { id: string; name: string };

const column = createDataGridColumnHelper<Fruit>();

const columns = column.columns([column.accessor("name", { header: "Fruit", size: 160 })]);

const fruits: readonly Fruit[] = [
  { id: "apple", name: "Apple" },
  { id: "banana", name: "Banana" },
  { id: "cherry", name: "Cherry" },
];

export function Demo(props: DataGridSelectionBarProps) {
  const store = createDataGrid<Fruit>({
    data: fruits,
    columns,
    getRowId: (fruit) => fruit.id,
    withRowSelection: true,
    tableOptions: { initialState: { rowSelection: { apple: true, banana: true } } },
  });
  return (
    <DataGrid<Fruit> store={store} w="100%">
      <DataGrid.SelectionBar {...props} />
    </DataGrid>
  );
}
