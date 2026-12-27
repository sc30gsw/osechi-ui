import { untrack } from "solid-js";
import {
  constructRow,
  type Row,
  type RowData,
  type RowModel,
  type Table,
} from "#/src/internal-table-core.ts";

type NoFeatures = Record<never, never>;
type AnyRow = Row<NoFeatures, RowData>;
type AnyRowModel = RowModel<NoFeatures, RowData>;
type AnyTable = Table<NoFeatures, RowData>;
type RowsById = AnyRowModel["rowsById"];
type Inputs = {
  data: readonly RowData[];
  columns: AnyTable["options"]["columns"];
  getRowId: AnyTable["options"]["getRowId"];
  getSubRows: AnyTable["options"]["getSubRows"];
};
type Built = { inputs: Inputs; model: AnyRowModel };
type Place = { index: number; depth: number; parent: AnyRow | undefined };

type Branch = { readonly next: WeakMap<object, Branch>; built?: Built };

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

function branchOf(root: Branch, keys: readonly object[]): Branch {
  return keys.reduce<Branch>((branch, key) => {
    const next = branch.next.get(key) ?? { next: new WeakMap() };
    branch.next.set(key, next);
    return next;
  }, root);
}

/**
 * The row model of the records, which reuses the rows of the one before. A model is kept at least
 * while its records, columns, `getRowId` and `getSubRows` are all held, so a handler finds the rows
 * on the page whatever changes wait.
 */
export function createReusingRowModel(table: AnyTable): () => AnyRowModel {
  const none = {};
  const root: Branch = { next: new WeakMap() };
  const newest: { built?: Built } = {};
  return () => {
    const inputs = inputsOf(table);
    const branch = branchOf(root, [
      inputs.getRowId ?? none,
      inputs.getSubRows ?? none,
      inputs.columns,
      inputs.data,
    ]);
    branch.built ??= { inputs, model: untrack(() => modelFrom(table, inputs, newest.built)) };
    newest.built = branch.built;
    return branch.built.model;
  };
}
