import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridNumberFilterProps,
  numberFilterFn,
} from "@osechi/data-grid";
import { createMemo } from "solid-js";

type Room = { id: string; seats: number };

const column = createDataGridColumnHelper<Room>();

const rooms: readonly Room[] = [
  { id: "atelier", seats: 12 },
  { id: "library", seats: 40 },
  { id: "studio", seats: 6 },
];

export function Demo(props: DataGridNumberFilterProps) {
  const columns = createMemo(() =>
    column.columns([
      column.accessor("seats", {
        id: props.column,
        header: "Seats",
        size: 140,
        filterFn: numberFilterFn,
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
        <DataGrid.NumberFilter {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
