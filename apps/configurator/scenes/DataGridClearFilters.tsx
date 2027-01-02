import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridClearFiltersProps,
  selectFilterFn,
  textFilterFn,
} from "@osechi/data-grid";

type Room = { id: string; name: string; floor: string; free: boolean };

const column = createDataGridColumnHelper<Room>();

const columns = column.columns([
  column.accessor("name", { header: "Room", size: 140, filterFn: textFilterFn }),
  column.accessor("floor", { header: "Floor", size: 120, filterFn: selectFilterFn }),
  column.accessor("free", {
    header: "Free",
    size: 90,
    filterFn: "equals",
    cell: ({ getValue }) => (getValue() ? "Yes" : "No"),
  }),
]);

const rooms: readonly Room[] = [
  { id: "atelier", name: "Atelier", floor: "First", free: false },
  { id: "library", name: "Library", floor: "First", free: true },
  { id: "studio", name: "Studio", floor: "Second", free: true },
];

export function Demo(props: DataGridClearFiltersProps) {
  const store = createDataGrid<Room>({
    data: rooms,
    columns,
    getRowId: (room) => room.id,
    withFaceting: true,
    tableOptions: { initialState: { columnFilters: [{ id: "floor", value: ["First"] }] } },
  });
  return (
    <DataGrid<Room> store={store} w="100%">
      <DataGrid.Toolbar>
        <DataGrid.ClearFilters {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
