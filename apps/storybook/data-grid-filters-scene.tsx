import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridColumnFilters,
  numberFilterFn,
  selectFilterFn,
  textFilterFn,
} from "@osechi/data-grid";
import type { JSX } from "@solidjs/web";

type Room = { id: string; name: string; floor: string; seats: number; free: boolean };

const column = createDataGridColumnHelper<Room>();

const columns = column.columns([
  column.accessor("name", { header: "Room", size: 140, filterFn: textFilterFn }),
  column.accessor("floor", { header: "Floor", size: 100, filterFn: selectFilterFn }),
  column.accessor("seats", { header: "Seats", size: 90, filterFn: numberFilterFn }),
  column.accessor("free", {
    header: "Free",
    size: 90,
    filterFn: "equals",
    cell: ({ getValue }) => (getValue() ? "Yes" : "No"),
  }),
]);

const rooms: readonly Room[] = [
  { id: "elm", name: "Elm", floor: "First", seats: 4, free: true },
  { id: "ash", name: "Ash", floor: "Second", seats: 12, free: false },
  { id: "oak", name: "Oak", floor: "First", seats: 8, free: false },
  { id: "fir", name: "Fir", floor: "Third", seats: 20, free: true },
];

type DataGridFiltersSceneProps = {
  readonly filters?: DataGridColumnFilters;
  readonly children: JSX.Element;
};

export function DataGridFiltersScene(props: DataGridFiltersSceneProps) {
  const store = createDataGrid<Room>({
    data: rooms,
    columns,
    getRowId: (room) => room.id,
    withFaceting: true,
    get tableOptions() {
      return { initialState: { columnFilters: props.filters ?? [] } };
    },
  });
  return (
    <DataGrid<Room> store={store} w="100%">
      <DataGrid.Toolbar>{props.children}</DataGrid.Toolbar>
    </DataGrid>
  );
}

export function roomsIn(canvasElement: HTMLElement): (string | undefined)[] {
  return [...canvasElement.querySelectorAll<HTMLElement>("tbody tr")].map(
    ({ dataset }) => dataset.rowId,
  );
}
