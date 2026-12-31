import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import {
  booleansIn,
  keyOf,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { modelGraph } from "../../primitives/tests/support/model-graph.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { focusSettled } from "#/tests/support/harness.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

const graph = await modelGraph("formal/data-grid-row-focus/DataGridRowFocus.tla.ts");
const where = "the row focus replay";
const none = 0;
const every = [1, 2, 3, 4];

const rowsIn = (shown: TlaValue) => every.filter((row) => booleansIn(shown, where)[row - 1]);

type Numbered = { id: string };

const column = createDataGridColumnHelper<Numbered>();

function modelledGrid() {
  const [shown, setShown] = createSignal<readonly number[]>(every);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => {
    const store = createDataGrid<Numbered>({
      data: () => shown().map((row) => ({ id: `${row}` })),
      columns: column.columns([column.accessor("id", {})]),
      getRowId: ({ id }) => id,
    });
    return <DataGrid<Numbered> store={store} />;
  }, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const rows = () => [...host.querySelectorAll<HTMLElement>("tbody tr[data-row-id]")];
  const idOf = (row: HTMLElement) => Number(row.dataset.rowId);
  const focused = () => rows().find((row) => row === document.activeElement);
  const focusOn = (id: number) => {
    if (id === none) focused()?.blur();
    else
      rows()
        .find((row) => idOf(row) === id)
        ?.focus();
    flush();
  };
  const show = (next: readonly number[]) => {
    setShown(next);
    flush();
  };
  const acts: Readonly<Record<string, (value: TlaValue) => void>> = {
    press: (key) =>
      focused()?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: stringIn(key, where),
          bubbles: true,
          cancelable: true,
        }),
      ),
    focusOn: (id) => focusOn(Number(id)),
    comeOrGo: (id) => show(every.filter((row) => shown().includes(row) !== (row === Number(id)))),
    turnPage: () => show(every.filter((row) => !shown().includes(row))),
  };
  return {
    startAt: (vars: Vars) => {
      show(every);
      focusOn(numberIn(vars.held, where));
      if (numberIn(vars.focus, where) === none) focusOn(none);
      show(rowsIn(vars.shown));
    },
    take: ({ action, parameters }: GraphEdge) => {
      acts[action](parameters[0]);
      flush();
    },
    got: () => {
      const row = focused();
      return {
        shown: rows().map(idOf),
        focus: row === undefined ? none : idOf(row),
        tabStops: rows().flatMap((each) => (each.tabIndex === 0 ? [idOf(each)] : [])),
      };
    },
  };
}

function expectedOf({ shown, focus, tabStop }: Vars) {
  const stop = numberIn(tabStop, where);
  return {
    shown: rowsIn(shown),
    focus: numberIn(focus, where),
    tabStops: stop === none ? [] : [stop],
  };
}

test(
  "a grid takes every step of the row focus model once a row has had focus: its rows, the one with focus and its one tab stop are the model's",
  { timeout: 60_000 },
  async () => {
    const grid = modelledGrid();
    const wrong: string[] = [];
    let taken = 0;
    for (const { id, vars } of graph.states.values()) {
      if (numberIn(vars.held, where) === none) continue;
      for (const edge of graph.out.get(id) ?? []) {
        const to = graph.states.get(edge.to)?.vars;
        if (to === undefined) throw new Error(`the model's graph has no state ${edge.to}.`);
        grid.startAt(vars);
        await focusSettled();
        grid.take(edge);
        await focusSettled();
        taken += 1;
        const [got, expected] = [grid.got(), expectedOf(to)].map(keyOf);
        if (got !== expected) wrong.push(`${keyOf(vars)}, ${edge.label}: ${got}, not ${expected}`);
      }
    }
    expect(taken).toBe(816);
    expect(wrong.slice(0, 3)).toEqual([]);
  },
);
