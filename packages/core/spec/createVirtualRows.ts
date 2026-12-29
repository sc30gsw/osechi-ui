import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createVirtualRows"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");
const rowHeight = 40;
const count = 1000;
const keys = Array.from({ length: count }, (_, index) => `row ${index}`);

const virtualRowsIn = (
  { exports, inside }: Rendered,
  options: Partial<Library.VirtualRowsOptions> = {},
): Library.VirtualRows =>
  inside(() =>
    (exports as unknown as typeof Library).createVirtualRows({
      keys: () => keys,
      estimateHeight: rowHeight,
      ...options,
    }),
  );

function scrollerOf(rows: Library.VirtualRows) {
  const scroller = document.createElement("div");
  const content = document.createElement("div");
  scroller.style.height = "200px";
  scroller.style.overflow = "auto";
  content.style.height = `${count * rowHeight}px`;
  scroller.append(content);
  document.body.append(scroller);
  rows.scrollerRef(scroller);
  return Object.assign(scroller, { [Symbol.dispose]: () => scroller.remove() });
}

function layoutOf(rows: Library.VirtualRows) {
  const entries = rows.entries();
  const drawn = entries.filter((entry) => entry.kind === "row");
  const first = entries.findIndex((entry) => entry.kind === "row");
  const heightOf = (entry: (typeof entries)[number]) => (entry.kind === "space" ? entry.height : 0);
  const sum = (part: typeof entries) => part.reduce((height, entry) => height + heightOf(entry), 0);
  return {
    from: drawn[0]?.index ?? -1,
    to: drawn.at(-1)?.index ?? -1,
    keys: drawn.map(({ key }) => key),
    above: sum(entries.slice(0, first)),
    below: sum(entries.slice(first)),
    elementsAbove: first,
  };
}

export const createVirtualRowsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createVirtualRows.entries.before-a-scroller",
      says: "before scrollerRef has an element, entries gives the first rows and one space for the rest, and nothing for no keys",
      about: "export createVirtualRows",
      fixture: target,
      assert: (rendered) => {
        const { from, to, above, below } = layoutOf(virtualRowsIn(rendered));
        expect({ from, above }).toEqual({ from: 0, above: 0 });
        expect(to).toBeLessThan(20);
        expect(below).toBe((count - 1 - to) * rowHeight);
        expect(virtualRowsIn(rendered, { keys: () => [] }).entries()).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createVirtualRows.entries.in-view",
      says: "entries gives the rows in view, with spaces above and below as high as the rows they stand for, and an even number of elements above a row exactly when its index is even",
      about: "export createVirtualRows",
      fixture: target,
      assert: async (rendered) => {
        const rows = virtualRowsIn(rendered);
        using scroller = scrollerOf(rows);
        for (const top of [0, 320, 4000, 4040, count * rowHeight - 200]) {
          scroller.scrollTop = top;
          const firstInView = top / rowHeight;
          await expect
            .poll(() => layoutOf(rows).keys, { message: `at ${top}` })
            .toEqual(
              expect.arrayContaining(keys.slice(firstInView, firstInView + 200 / rowHeight)),
            );
          const { from, to, above, below, elementsAbove } = layoutOf(rows);
          expect(above, `above at ${top}`).toBe(from * rowHeight);
          expect(below, `below at ${top}`).toBe((count - 1 - to) * rowHeight);
          expect(elementsAbove % 2, `elements above at ${top}`).toBe(from % 2);
        }
      },
      status: "holds",
    },
    {
      id: "createVirtualRows.entries.overscan",
      says: "overscan is the number of rows drawn past each edge of the view",
      about: "export createVirtualRows",
      fixture: target,
      assert: async (rendered) => {
        const rows = virtualRowsIn(rendered, { overscan: 1 });
        using scroller = scrollerOf(rows);
        scroller.scrollTop = 4000;
        await expect.poll(() => layoutOf(rows).keys).toEqual(keys.slice(99, 106));
      },
      status: "holds",
    },
    {
      id: "createVirtualRows.showRow.start",
      says: "showRow with start scrolls until the row of a key is right under a header of headerHeight, and a key the rows have not leaves the view as it is",
      about: "export createVirtualRows",
      fixture: target,
      assert: async (rendered) => {
        const rows = virtualRowsIn(rendered, { headerHeight: 36 });
        using scroller = scrollerOf(rows);
        await expect.poll(() => layoutOf(rows).keys).toContain("row 4");
        rows.showRow("row 500", "start");
        expect(scroller.scrollTop).toBe(500 * rowHeight);
        rows.showRow("no such row", "start");
        expect(scroller.scrollTop).toBe(500 * rowHeight);
      },
      status: "holds",
    },
  ],
};
