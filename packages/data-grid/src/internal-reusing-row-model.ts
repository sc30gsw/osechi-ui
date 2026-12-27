import {
  constructRow,
  type Row,
  type RowData,
  type RowModel,
  type Table,
  type TableFeatures,
} from "#/src/internal-table-core.ts";
import { untrack } from "solid-js";

type AnyRow = Row<TableFeatures, RowData>;
type AnyRowModel = RowModel<TableFeatures, RowData>;
type AnyTable = Table<TableFeatures, RowData>;
type Inputs = { data: readonly RowData[]; columns: unknown; getRowId: unknown };
type Built = { inputs: Inputs; model: AnyRowModel };
type Place = { index: number; depth: number; parent: AnyRow | undefined };

const resets = [
  "autoResetExpanded",
  "autoResetPageIndex",
  "autoResetSorting",
  "autoResetCellSelection",
] as const;

function inputsOf(table: AnyTable): Inputs {
  return {
    data: table.options.data,
    columns: table.options.columns,
    getRowId: untrack(() => table.options.getRowId),
  };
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

function walk(
  table: AnyTable,
  data: readonly RowData[],
  before: AnyRowModel["rowsById"],
): AnyRowModel {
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

function replaceChanged(
  table: AnyTable,
  data: readonly RowData[],
  built: Built,
): AnyRowModel | undefined {
  const flat =
    table.options.getSubRows === undefined &&
    built.model.flatRows.length === built.model.rows.length;
  if (!flat || data.length !== built.inputs.data.length) return undefined;
  const next = built.model.rows.slice();
  const replaced: AnyRow[] = [];
  const inPlace = data.every((record, index) => {
    if (record === built.inputs.data[index]) return true;
    const row = built.model.rows[index];
    if (
      row === undefined ||
      built.model.rowsById[row.id] !== row ||
      table.getRowId(record, index) !== row.id
    )
      return false;
    const replacement = constructRow(table, row.id, record, index, 0);
    next[index] = replacement;
    replaced.push(replacement);
    return true;
  });
  if (!inPlace) return undefined;
  for (const row of replaced) built.model.rowsById[row.id] = row;
  return { rows: next, flatRows: next, rowsById: built.model.rowsById };
}

function rebuilt(table: AnyTable, inputs: Inputs, built: Built | undefined): AnyRowModel {
  if (built === undefined || built.inputs.columns !== inputs.columns)
    return walk(table, inputs.data, Object.create(null));
  const replaced =
    built.inputs.getRowId === inputs.getRowId
      ? replaceChanged(table, inputs.data, built)
      : undefined;
  return replaced ?? walk(table, inputs.data, built.model.rowsById);
}

export function createReusingRowModel(table: AnyTable): () => AnyRowModel {
  const last: { built?: Built } = {};
  return () => {
    const { built } = last;
    const inputs = inputsOf(table);
    if (built?.inputs.data === inputs.data && built.inputs.columns === inputs.columns)
      return built.model;
    const model = untrack(() => rebuilt(table, inputs, built));
    last.built = { inputs, model };
    if (built !== undefined && built.inputs.data !== inputs.data)
      table._reactivity.schedule(() => {
        for (const reset of resets) Reflect.get(table, reset)?.();
      });
    return model;
  };
}
