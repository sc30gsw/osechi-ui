import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { firstPageOf, lastPageOf, pagesAround, pageWithin } from "#/src/internal-pages.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("the first page is a whole number of at least 1, the last one at least the first, and a page outside becomes the nearest", () => {
  expect([firstPageOf(5.9), firstPageOf(0), firstPageOf(-3)]).toEqual([5, 1, 1]);
  expect([lastPageOf(45.21, 1), lastPageOf(-5, 1), lastPageOf(3, 5)]).toEqual([45, 1, 5]);
  expect([pageWithin(0, 1, 9), pageWithin(4, 1, 9), pageWithin(10, 1, 9)]).toEqual([1, 4, 9]);
});

test("pagesAround shows every page when they fit, and dots on the side or sides where two or more are left out", () => {
  const ten = { start: 1, end: 10, siblings: 1, boundaries: 1 };

  expect(pagesAround(1, { ...ten, end: 7 })).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pagesAround(1, { ...ten, end: 8 })).toEqual([1, 2, 3, 4, 5, "dots", 8]);
  expect(pagesAround(1, ten)).toEqual([1, 2, 3, 4, 5, "dots", 10]);
  expect(pagesAround(5, ten)).toEqual([1, "dots", 4, 5, 6, "dots", 10]);
  expect(pagesAround(7, ten)).toEqual([1, "dots", 6, 7, 8, 9, 10]);
  expect(pagesAround(5, { ...ten, boundaries: 0 })).toEqual(["dots", 4, 5, 6, "dots"]);
});

test("for every active page among generated pages, siblings and boundaries, the row keeps one length, rises, holds the ends, the active page and its siblings, and puts dots only for two pages or more", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.record({
        start: fc.integer({ min: 1, max: 9 }),
        size: fc.integer({ min: 1, max: 40 }),
        siblings: fc.nat(4),
        boundaries: fc.nat(4),
      }),
      ({ start, size, siblings, boundaries }) => {
        const end = start + size - 1;
        const everyPage = Array.from({ length: size }, (_, index) => start + index);
        const length = Math.min(size, siblings * 2 + 3 + boundaries * 2);
        for (const active of everyPage) {
          const row = pagesAround(active, { start, end, siblings, boundaries });
          const wanted = everyPage.filter(
            (page) =>
              page < start + boundaries ||
              page > end - boundaries ||
              Math.abs(page - active) <= siblings,
          );
          expect(row).toHaveLength(length);
          expect(row).toEqual(expect.arrayContaining(wanted));
          for (const [place, page] of row.entries()) {
            const before = row[place - 1] ?? start - 1;
            const after = row[place + 1] ?? end + 1;
            if (page === "dots") expect(Number(after) - Number(before)).toBeGreaterThan(2);
            else if (typeof before === "number") expect(page).toBe(before + 1);
          }
        }
      },
    ),
  );
});
