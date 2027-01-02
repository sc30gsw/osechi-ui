import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridProps,
} from "@osechi/data-grid";

type Plan = { id: string; name: string; seats: number };

const column = createDataGridColumnHelper<Plan>();

const columns = column.columns([
  column.accessor("name", { header: "Plan", size: 160 }),
  column.accessor("seats", { header: "Seats", size: 110, meta: { align: "end" } }),
]);

const plans: readonly Plan[] = [
  { id: "solo", name: "Solo", seats: 1 },
  { id: "team", name: "Team", seats: 12 },
  { id: "studio", name: "Studio", seats: 40 },
];

type DataGridSceneProps = {
  readonly pageSize?: number;
  readonly selected?: readonly string[];
  readonly children: DataGridProps<Plan>["children"];
};

export function DataGridScene(props: DataGridSceneProps) {
  const store = createDataGrid<Plan>({
    data: plans,
    columns,
    getRowId: (plan) => plan.id,
    get pageSize() {
      return props.pageSize;
    },
    withGlobalFilter: true,
    withRowSelection: true,
    get tableOptions() {
      return {
        initialState: {
          rowSelection: Object.fromEntries((props.selected ?? []).map((id) => [id, true] as const)),
        },
      };
    },
  });
  return (
    <DataGrid<Plan> store={store} w="100%">
      {props.children}
    </DataGrid>
  );
}
