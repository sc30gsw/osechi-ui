import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { booleanIn, numberIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  modelGraph,
  takeEveryStepFromAStart,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridStore } from "#/src/types.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

const graph = await modelGraph("formal/data-grid-pagination/DataGridPagination.tla.ts");
const where = "the paging replay";

type Counted = { id: string };

const recordsOf = (count: number): readonly Counted[] =>
  Array.from({ length: count }, (_, at) => ({ id: `${at}` }));

function modelledGrid(vars: Vars) {
  const [records, setRecords] = createSignal(recordsOf(numberIn(vars.rows, where)));
  const [pageSize, setPageSize] = createSignal(numberIn(vars.size, where));
  let store: DataGridStore<Counted>;
  const { all } = drawn(() => {
    store = createDataGrid<Counted>({
      data: records,
      columns: [{ accessorKey: "id", header: "Id", enableSorting: true }],
      getRowId: ({ id }) => id,
      withRowNumbers: true,
      autoResetPageIndex: booleanIn(vars.startsAgain, where),
      get pageSize() {
        return pageSize();
      },
    });
    return <DataGrid<Counted> store={store} />;
  });
  const change = (by: number) => setRecords((before) => recordsOf(before.length + by));
  const steps: Readonly<Record<string, () => void>> = {
    next: () => store.table.nextPage(),
    previous: () => store.table.previousPage(),
    addARow: () => change(1),
    removeARow: () => change(-1),
    removeEveryRow: () => setRecords([]),
    sort: () => store.table.setSorting(([by]) => [{ id: "id", desc: by?.desc !== true }]),
    resize: () => setPageSize((size) => (size === 2 ? 3 : 2)),
  };
  return {
    take: (label: string) => {
      steps[label]?.();
      flush();
    },
    got: () => ({
      ...store.pagination,
      numbers: all("tbody tr[data-row-id] td:first-child").map(({ textContent }) =>
        Number(textContent),
      ),
    }),
  };
}

function expectedOf(vars: Vars) {
  const [rows, pageSize, pageIndex] = [vars.rows, vars.size, vars.page].map((value) =>
    numberIn(value, where),
  ) as [number, number, number];
  const numbers = recordsOf(rows).map((_, at) => at + 1);
  return {
    pageIndex,
    pageSize,
    numbers: numbers.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
  };
}

test("a grid takes every step of the paging model: its page, the size of it and the numbers of the rows it shows are the model's", async () => {
  const taken = await takeEveryStepFromAStart(graph, async ({ start, steps, edge }) => {
    const grid = modelledGrid(start.vars);
    for (const { label } of steps) grid.take(label);
    expect(grid.got(), steps.map(({ label }) => label).join(", ")).toEqual(
      expectedOf(varsOf(graph, edge.to)),
    );
  });
  expect(taken).toBe(197);
});
