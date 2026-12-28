import * as fc from "fast-check";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridColumnDef,
  DataGridOptions,
  DataGridRow,
  DataGridStore,
} from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Item = { id: string; value: number; children?: Item[] };
type Row = DataGridRow<Item>;
type Edit = (items: readonly Item[]) => Item[];
type Shape = {
  records: readonly Item[];
  columns: DataGridColumnDef<Item>[];
  tree: boolean;
  rowId: DataGridOptions<Item>["getRowId"];
};

const plain: DataGridColumnDef<Item>[] = [{ id: "value", accessorFn: ({ value }) => value }];
const doubled: DataGridColumnDef<Item>[] = [{ id: "value", accessorFn: ({ value }) => value * 2 }];

const ids = ["a", "b", "c", "d", "e", "f"];
const place = fc.nat({ max: 5 });
const value = fc.nat({ max: 9 });
const leaf = fc.record({ id: fc.constantFrom(...ids), value });
const item = fc.record({
  id: fc.constantFrom(...ids),
  value,
  children: fc.option(fc.array(leaf, { maxLength: 3 }), { nil: undefined }),
});
const uniqueItems = fc.uniqueArray(item, { selector: ({ id }) => id, maxLength: 6 });

const at =
  (index: number, change: (item: Item) => Item[]): Edit =>
  (items) =>
    items.flatMap((item, position) => (position === index % items.length ? change(item) : [item]));

const edit: fc.Arbitrary<Edit> = fc.oneof(
  fc.constant<Edit>((items) => items as Item[]),
  fc.tuple(place, value).map(([index, next]) => at(index, (item) => [{ ...item, value: next }])),
  place.map((index) => at(index, () => [])),
  place.map((index) =>
    at(index, (item) => [
      { ...item, children: item.children?.map((child) => ({ ...child, value: child.value + 1 })) },
    ]),
  ),
  fc.tuple(place, place).map(([from, to]): Edit => (items) => {
    const rest = items.filter((_, index) => index !== from);
    return [...rest.slice(0, to), ...items.slice(from, from + 1), ...rest.slice(to)];
  }),
  fc.constant<Edit>((items) =>
    items.map((item, index) => ({ ...item, children: items.at(index - 1)?.children })),
  ),
  fc.constant<Edit>((items) => [
    ...items.flatMap(({ children }) => children ?? []),
    ...items.map(({ id, value }) => ({ id, value })),
  ]),
  leaf.map((above): Edit => (items) => [{ ...above, children: [...items] }]),
  item.map((added): Edit => (items) => [added, ...items.filter(({ id }) => id !== added.id)]),
  uniqueItems.map(
    (next): Edit =>
      () =>
        next,
  ),
  fc.constant<Edit>((items) => items.toReversed()),
);

const rowIds = [
  undefined,
  ({ id }: Item) => id,
  ({ id }: Item, _index: number, parent?: Row) =>
    parent === undefined ? id : `${parent.id}.${id}`,
];

const settings = fc.record({
  columns: fc.constantFrom(plain, doubled),
  tree: fc.boolean(),
  rowId: fc.constantFrom(...rowIds),
});
const start = settings.chain((given) =>
  uniqueItems.map((records): Shape => ({ ...given, records })),
);
const step = fc.record({ edit, change: fc.option(settings, { nil: {} }) });

function describeRow(row: Row): unknown {
  return {
    id: row.id,
    index: row.index,
    depth: row.depth,
    parentId: row.parentId,
    record: row.original,
    value: row.getValue("value"),
    subRows: row.subRows.map(describeRow),
  };
}

function described(grid: DataGridStore<Item>) {
  const { rows, flatRows, rowsById } = grid.table.getCoreRowModel();
  return {
    rows: rows.map(describeRow),
    flat: flatRows.map(describeRow),
    byId: Object.fromEntries(Object.entries(rowsById).map(([id, row]) => [id, describeRow(row)])),
  };
}

const gridOf = (shape: () => Shape) =>
  createDataGrid<Item>({
    data: () => shape().records,
    columns: () => shape().columns,
    get getRowId() {
      return shape().rowId;
    },
    tableOptions: {
      get getSubRows() {
        return shape().tree ? ({ children }: Item) => children : undefined;
      },
    },
  });

test("a table whose records and columns change holds the rows of a table made new from them", async (context) => {
  await assertProperty(
    context,
    fc.property(start, fc.array(step, { maxLength: 8 }), (first, steps) => {
      const { grid, setShape } = mount(() => {
        const [shape, setShape] = createSignal(first);
        return { grid: gridOf(shape), setShape };
      });
      described(grid);

      steps.reduce((before, { edit, change }) => {
        const next = { ...before, ...change, records: edit(before.records) };
        setShape(next);
        flush();
        expect(described(grid)).toEqual(described(mount(() => gridOf(() => next))));
        return next;
      }, first);
      unmount();
    }),
  );
});
