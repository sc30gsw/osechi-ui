import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  booleansIn,
  keyOf,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { modelGraph } from "../../primitives/tests/support/model-graph.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridStore } from "#/src/types.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

const graph = await modelGraph("formal/data-grid-row-selection/DataGridRowSelection.tla.ts");
const where = "the row selection replay";
const none = 0;
const every = [1, 2, 3, 4];

const orderIn = (order: TlaValue) => stringIn(order, where).split("").map(Number);
const selectedIn = (selected: TlaValue) =>
  every.filter((row) => booleansIn(selected, where)[row - 1]);

type Placed = { id: string; place: number };

const column = createDataGridColumnHelper<Placed>();

function modelledGrid(takesSecondRow: boolean, several: boolean) {
  const [order, setOrder] = createSignal<readonly number[]>(every);
  const host = document.createElement("div");
  document.body.append(host);
  let store: DataGridStore<Placed>;
  const dispose = render(() => {
    store = createDataGrid<Placed>({
      data: () =>
        order()
          .map((row, place) => ({ id: `${row}`, place }))
          .toSorted((one, other) => Number(one.id) - Number(other.id)),
      columns: column.columns([
        column.accessor("id", {}),
        column.accessor("place", { enableSorting: true }),
      ]),
      getRowId: ({ id }) => id,
      withRowSelection: true,
      enableRowSelection: ({ id }) => takesSecondRow || id !== "2",
      enableMultiRowSelection: several,
      sorting: [{ id: "place", desc: false }],
    });
    return <DataGrid<Placed> store={store} selectOnRowClick />;
  }, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const rows = () => [...host.querySelectorAll<HTMLElement>("tbody tr[data-row-id]")];
  const rowOf = (id: TlaValue) =>
    rows().find((row) => row.dataset.rowId === `${numberIn(id, where)}`);
  const click = (element: Element | null | undefined, shiftKey = false) => {
    if (!element) throw new Error("the grid does not show what the model presses.");
    element.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, shiftKey }),
    );
  };
  const acts: Readonly<Record<string, (value: TlaValue) => void>> = {
    press: (id) => click(rowOf(id)?.querySelector("input")),
    shiftPress: (id) => click(rowOf(id)?.querySelector("input"), true),
    clickRow: (id) => click(rowOf(id)),
    pressAll: () => click(host.querySelector("thead input")),
    show: (next) => setOrder(orderIn(next)),
  };
  return {
    startAt: (vars: Vars) => {
      setOrder(orderIn(vars.order));
      store.table.setRowSelection(
        Object.fromEntries(selectedIn(vars.selected).map((row) => [row, true])),
      );
      const anchor = numberIn(vars.anchor, where);
      store.table._lastSelectedRowId = anchor === none ? null : `${anchor}`;
      flush();
    },
    take: ({ action, parameters }: GraphEdge) => {
      acts[action](parameters[0]);
      flush();
    },
    got: () => ({
      order: rows().map((row) => Number(row.dataset.rowId)),
      marked: rows().flatMap((row) =>
        row.dataset.selected === undefined ? [] : [Number(row.dataset.rowId)],
      ),
      boxes: rows().flatMap((row) =>
        row.querySelector("input")?.checked ? [Number(row.dataset.rowId)] : [],
      ),
      selected: Object.keys(store.rowSelection).map(Number),
      anchor: Number(store.table._lastSelectedRowId ?? none),
    }),
  };
}

function expectedOf(vars: Vars) {
  const order = orderIn(vars.order);
  const selected = selectedIn(vars.selected);
  const shown = order.filter((row) => selected.includes(row));
  return { order, marked: shown, boxes: shown, selected, anchor: numberIn(vars.anchor, where) };
}

test(
  "a grid takes every step of the row selection model: its rows, the ones selected, their boxes and the start of a range are the model's",
  { timeout: 60_000 },
  () => {
    const grids = new Map<string, ReturnType<typeof modelledGrid>>();
    const wrong: string[] = [];
    let taken = 0;
    for (const { id, vars } of graph.states.values()) {
      const kind = keyOf([vars.takesSecondRow, vars.several]);
      const grid =
        grids.get(kind) ??
        modelledGrid(booleanIn(vars.takesSecondRow, where), booleanIn(vars.several, where));
      grids.set(kind, grid);
      for (const edge of graph.out.get(id) ?? []) {
        const to = graph.states.get(edge.to)?.vars;
        if (to === undefined) throw new Error(`the model's graph has no state ${edge.to}.`);
        grid.startAt(vars);
        grid.take(edge);
        taken += 1;
        const [got, expected] = [grid.got(), expectedOf(to)].map(keyOf);
        if (got !== expected) wrong.push(`${keyOf(vars)}, ${edge.label}: ${got}, not ${expected}`);
      }
    }
    expect(taken).toBe(4008);
    expect(wrong.slice(0, 3)).toEqual([]);
  },
);
