import { untrack } from "solid-js";
import {
  constructRow,
  type Row,
  type RowData,
  type RowModel,
  type StockFeatures,
  type Table,
} from "#/src/internal-table-core.ts";

type AnyRow = Row<StockFeatures, RowData>;
type AnyRowModel = RowModel<StockFeatures, RowData>;
type AnyTable = Table<StockFeatures, RowData>;
type RowsById = AnyRowModel["rowsById"];
type Inputs = {
  data: readonly RowData[];
  columns: unknown;
  getRowId: unknown;
  getSubRows: unknown;
};
type Built = { inputs: Inputs; model: AnyRowModel };
type Place = { index: number; depth: number; parent: AnyRow | undefined };

const buildsKept = 2;

function inputsOf(table: AnyTable): Inputs {
  return {
    data: table.options.data,
    columns: table.options.columns,
    getRowId: table.options.getRowId,
    getSubRows: table.options.getSubRows,
  };
}

function sameSettings(inputs: Inputs, before: Inputs): boolean {
  return (
    inputs.columns === before.columns &&
    inputs.getRowId === before.getRowId &&
    inputs.getSubRows === before.getSubRows
  );
}

function sameRows(rows: readonly AnyRow[], before: readonly AnyRow[]): boolean {
  return rows.length === before.length && rows.every((row, index) => row === before[index]);
}

function keepsItsPlace(row: AnyRow, record: unknown, place: Place): boolean {
  return (
    row.original === record &&
    row.index === place.index &&
    row.depth === place.depth &&
    row.parentId === place.parent?.id
  );
}

function walk(table: AnyTable, data: readonly RowData[], before: RowsById): AnyRowModel {
  const model: AnyRowModel = { rows: [], flatRows: [], rowsById: Object.create(null) };
  const rowsOf = (records: readonly RowData[], depth: number, parent?: AnyRow): AnyRow[] =>
    records.map((record, index) => {
      const id = table.getRowId(record, index, parent);
      const old = before[id];
      const children = table.options.getSubRows?.(record, index);
      const build = () => constructRow(table, id, record, index, depth, undefined, parent?.id);
      const kept = old !== undefined && keepsItsPlace(old, record, { index, depth, parent });
      const place = model.flatRows.length;
      const row = kept ? old : build();
      model.rowsById[id] = row;
      model.flatRows.push(row);
      const subRows = children?.length ? rowsOf(children, depth + 1, row) : [];
      if (!kept || sameRows(subRows, row.subRows)) {
        row.originalSubRows = children;
        row.subRows = subRows;
        return row;
      }
      const rebuilt = build();
      rebuilt.originalSubRows = children;
      rebuilt.subRows = subRows;
      if (model.rowsById[id] === row) model.rowsById[id] = rebuilt;
      model.flatRows[place] = rebuilt;
      return rebuilt;
    });
  model.rows = rowsOf(data, 0);
  return model;
}

function flatModel(rows: AnyRow[]): AnyRowModel {
  const found: { byId?: RowsById } = {};
  return {
    rows,
    flatRows: rows,
    get rowsById() {
      found.byId ??= rows.reduce<RowsById>((byId, row) => {
        byId[row.id] = row;
        return byId;
      }, Object.create(null));
      return found.byId;
    },
  };
}

function replaceChanged(
  table: AnyTable,
  data: readonly RowData[],
  built: Built,
): AnyRowModel | undefined {
  if (table.options.getSubRows !== undefined || data.length !== built.inputs.data.length)
    return undefined;
  const next = built.model.rows.slice();
  const inPlace = data.every((record, index) => {
    if (record === built.inputs.data[index]) return true;
    const row = built.model.rows[index];
    if (row === undefined || table.getRowId(record, index) !== row.id) return false;
    next[index] = constructRow(table, row.id, record, index, 0);
    return true;
  });
  return inPlace ? flatModel(next) : undefined;
}

function modelFrom(table: AnyTable, inputs: Inputs, last: Built | undefined): AnyRowModel {
  if (last === undefined || last.inputs.columns !== inputs.columns)
    return walk(table, inputs.data, Object.create(null));
  const replaced = sameSettings(inputs, last.inputs)
    ? replaceChanged(table, inputs.data, last)
    : undefined;
  return replaced ?? walk(table, inputs.data, last.model.rowsById);
}

export function createReusingRowModel(table: AnyTable): () => AnyRowModel {
  const builds: Built[] = [];
  return () => {
    const inputs = inputsOf(table);
    const at = builds.findIndex(
      (built) => built.inputs.data === inputs.data && sameSettings(inputs, built.inputs),
    );
    const [found] = at === -1 ? [] : builds.splice(at, 1);
    const built = found ?? { inputs, model: untrack(() => modelFrom(table, inputs, builds[0])) };
    builds.unshift(built);
    builds.length = Math.min(builds.length, buildsKept);
    return built.model;
  };
}
