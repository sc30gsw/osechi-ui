import { expect, test } from "vite-plus/test";
import { type DrawnRow, placed } from "#/src/virtual-rows.ts";

const drawn = (...indexes: number[]): DrawnRow[] =>
  indexes.map((index) => ({ key: `k${index}`, index, start: index * 10, size: 10 }));

const rowOf = (row: DrawnRow) => ({ kind: "row", id: `row:${row.key}`, height: 10, row });
const space = (place: string, height: number) => ({ kind: "space", id: `space:${place}`, height });

test("rows that are left out get a space of their height above and below, and none where no row is left out", () => {
  const all = drawn(0, 1, 2);
  expect(placed(all, 3, 30)).toEqual(all.map(rowOf));
  expect(placed(all, 5, 50)).toEqual([...all.map(rowOf), space("below", 20)]);
  const end = drawn(3, 4);
  expect(placed(end, 5, 50)).toEqual([space("above", 30), ...end.map(rowOf)]);
});

test("an even number of rows left out above gets one more space, so that each row keeps its stripe", () => {
  const rows = drawn(2, 3);
  expect(placed(rows, 5, 50)).toEqual([
    space("above", 20),
    space("even", 0),
    ...rows.map(rowOf),
    space("below", 10),
  ]);
});

test("a table without a drawn row has no entry", () => {
  expect(placed([], 5, 50)).toEqual([]);
});
