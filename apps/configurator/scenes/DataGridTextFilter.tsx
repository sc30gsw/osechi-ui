import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridTextFilterProps,
  textFilterFn,
} from "@osechi/data-grid";
import { createMemo } from "solid-js";

type Room = { id: string; name: string };

const column = createDataGridColumnHelper<Room>();

const rooms: readonly Room[] = [
  { id: "atelier", name: "Atelier" },
  { id: "library", name: "Library" },
  { id: "studio", name: "Studio" },
];

export function Demo(props: DataGridTextFilterProps) {
  const columns = createMemo(() =>
    column.columns([
      column.accessor("name", {
        id: props.column,
        header: "Room",
        size: 140,
        filterFn: textFilterFn,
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
        <DataGrid.TextFilter {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
