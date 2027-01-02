import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridPersistableState, DataGridTable } from "#/src/types.ts";

type Guard<Value> = (value: unknown) => value is Value;

export type SavedState = { readonly [Name in DataGridPersistableState]?: unknown };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isText = (value: unknown) => typeof value === "string";

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

function isListOf<Item>(value: unknown, isItem: Guard<Item>): value is Item[] {
  return Array.isArray(value) && value.every(isItem);
}

function isRecordOf<Value>(value: unknown, isValue: Guard<Value>): value is Record<string, Value> {
  return isRecord(value) && Object.values(value).every(isValue);
}

type Sort = { id: string; desc: boolean };
type Filter = { id: string; value: unknown };
type Page = { pageIndex: number; pageSize: number };

const isSort = (value: unknown): value is Sort =>
  isRecord(value) && isText(value["id"]) && typeof value["desc"] === "boolean";

const isFilter = (value: unknown): value is Filter =>
  isRecord(value) && isText(value["id"]) && "value" in value;

const isPage = (value: unknown): value is Page =>
  isRecord(value) &&
  isCount(value["pageIndex"]) &&
  isCount(value["pageSize"]) &&
  value["pageSize"] !== 0;

const isWidth = (value: unknown): value is number => Number.isFinite(value);

const isYesOrNo = (value: unknown): value is boolean => typeof value === "boolean";

type Restore = <Data extends RowData>(table: DataGridTable<Data>, saved: unknown) => void;

export const restoreState = {
  sorting: (table, saved) => {
    if (isListOf(saved, isSort)) table.setSorting(saved);
  },
  columnFilters: (table, saved) => {
    if (isListOf(saved, isFilter)) table.setColumnFilters(saved);
  },
  globalFilter: (table, saved) => {
    if (saved !== undefined) table.setGlobalFilter(saved);
  },
  pagination: (table, saved) => {
    if (isPage(saved)) table.setPagination(saved);
  },
  columnSizing: (table, saved) => {
    if (isRecordOf(saved, isWidth)) table.setColumnSizing(saved);
  },
  rowSelection: (table, saved) => {
    if (!isRecordOf(saved, isYesOrNo)) return;
    table.setRowSelection(
      Object.fromEntries(
        Object.entries(saved).flatMap(([id, isSelected]) => (isSelected ? [[id, true]] : [])),
      ),
    );
  },
} as const satisfies { readonly [Name in DataGridPersistableState]: Restore };
