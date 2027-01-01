import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridFooterProps,
} from "@osechi/data-grid";

type Seat = { id: string; seat: string };

const column = createDataGridColumnHelper<Seat>();

const columns = column.columns([column.accessor("seat", { header: "Seat", size: 160 })]);

const seats: readonly Seat[] = Array.from("ABCDEFGHIJKL", (id) => ({ id, seat: `Seat ${id}` }));

export function Demo(props: DataGridFooterProps) {
  const store = createDataGrid<Seat>({
    data: seats,
    columns,
    getRowId: (seat) => seat.id,
    pageSize: 5,
  });
  return (
    <DataGrid<Seat> store={store} w="100%">
      <DataGrid.Footer {...props} />
    </DataGrid>
  );
}
