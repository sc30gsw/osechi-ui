import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridSelectFilterProps,
  selectFilterFn,
} from "@osechi/data-grid";
import { createMemo } from "solid-js";

type Room = { id: string; floor: string };

const column = createDataGridColumnHelper<Room>();

const rooms: readonly Room[] = [
  { id: "atelier", floor: "First" },
  { id: "library", floor: "First" },
  { id: "studio", floor: "Second" },
];

export function Demo(props: DataGridSelectFilterProps) {
  const columns = createMemo(() =>
    column.columns([
      column.accessor("floor", {
        id: props.column,
        header: "Floor",
        size: 120,
        filterFn: selectFilterFn,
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
        <DataGrid.SelectFilter {...props} />
      </DataGrid.Toolbar>
    </DataGrid>
  );
}
