import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { fittingCount, rowsOf } from "#/src/overflow-list-fit.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const lists = fc.record({
  available: fc.integer({ min: 0, max: 100 }),
  gap: fc.integer({ min: 0, max: 20 }),
  items: fc.array(fc.integer({ min: 1, max: 60 }), { maxLength: 8 }),
  overflow: fc.integer({ min: 1, max: 40 }),
});

const rules = fc.record({
  collapseFrom: fc.constantFrom("start" as const, "end" as const),
  maxRows: fc.integer({ min: 0, max: 3 }),
});

test.each([
  [[], 0],
  [[50], 1],
  [[50, 50], 1],
  [[50, 51], 2],
  [[101], Number.POSITIVE_INFINITY],
])("%j takes %d rows of 100", (widths, rows) => {
  expect(rowsOf(widths, 100, 0)).toBe(rows);
});

test("what it keeps fits with the one that stands for the rest, and one more item would not", async (context) => {
  await assertProperty(
    context,
    fc.property(lists, rules, (sizes, { collapseFrom, maxRows }) => {
      const total = sizes.items.length;
      const count = fittingCount(sizes, { collapseFrom, maxRows, total });
      const rowsWith = (kept: number) => {
        const items =
          collapseFrom === "start" ? sizes.items.slice(total - kept) : sizes.items.slice(0, kept);
        const rest = kept < total ? [sizes.overflow] : [];
        const row = collapseFrom === "start" ? [...rest, ...items] : [...items, ...rest];
        return rowsOf(row, sizes.available, sizes.gap);
      };
      if (count > 0) expect(rowsWith(count)).toBeLessThanOrEqual(maxRows);
      if (count < total && maxRows > 0) expect(rowsWith(count + 1)).toBeGreaterThan(maxRows);
    }),
  );
});
