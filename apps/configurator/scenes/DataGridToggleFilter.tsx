import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridToggleFilterProps,
} from "@osechi/data-grid";
import { createMemo } from "solid-js";

type Room = { id: string; free: boolean };

const column = createDataGridColumnHelper<Room>();

const rooms: readonly Room[] = [
  { id: "atelier", free: false },
  { id: "library", free: true },
  { id: "studio", free: true },
];

export function Demo(props: DataGridToggleFilterProps) {
  const columns = createMemo(() =>
    column.columns([
      column.accessor("free", {
        id: props.column,
        header: "Free",
        size: 120,
        filterFn: "equals",
        cell: ({ getValue }) => (getValue() ? "Yes" : "No"),
      }),
    ]),
  );
  const store = createDataGrid<Room>({
    data: rooms,
    get columns() {
      return columns();
    },
    getRowId: (room) => room.id,
    withFaceting: true,
  });
  return (
    <DataGrid<Room> store={store} w="100%">
      <DataGrid.Toolbar>
        <DataGrid.ToggleFilter {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
