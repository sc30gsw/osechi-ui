import { createRoot } from "solid-js";
import { expect } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, PropsOf } from "#/spec/format.ts";

type Store = NonNullable<PropsOf<"DataGrid">["store"]>;

const { createDataGrid } = await builtLibraries<LibraryExports>();

const orderedGrid = createRoot(() =>
  createDataGrid({
    data: [{ name: "Alba" }, { name: "Brisa" }],
    columns: [{ id: "name", accessorKey: "name", header: "Name", enableSorting: true }],
    onRowOrderChange: () => undefined,
  }),
) as unknown as Store;

type RowOrder = {
  readonly props: readonly [];
  readonly parts: readonly ("dragHandle" | "headerCell")[];
  readonly variables: readonly [];
  readonly exports: readonly [];
};

export const rowOrderEntries: readonly FunctionEntry<RowOrder>[] = [
  {
    id: "DataGrid.row-order.handle",
    says: "each row that the user can move has a handle that fills its cell",
    about: "part dragHandle",
    fixture: fixture("DataGrid", { store: orderedGrid }),
    assert: ({ all }) => {
      const handles = all({ part: "dragHandle" });
      expect(handles).toHaveLength(2);
      for (const handle of handles) {
        const cell = handle.closest("td")?.getBoundingClientRect();
        expect(handle.getBoundingClientRect().width).toBeCloseTo(cell?.width ?? 0, 0);
      }
    },
    status: "holds",
  },
  {
    id: "DataGrid.row-order.label",
    says: "labels gives the handle its name, which is Drag to reorder without one",
    about: "part dragHandle",
    fixture: fixture("DataGrid", { store: orderedGrid }),
    assert: (rendered) => {
      const name = () => rendered.all({ part: "dragHandle" })[0]?.getAttribute("aria-label");
      expect(name()).toBe("Drag to reorder");
      rendered.update({ labels: { dragToReorder: "Ziehen" } });
      expect(name()).toBe("Ziehen");
    },
    status: "holds",
  },
  {
    id: "DataGrid.row-order.no-sort",
    says: "no header sorts while the user orders the rows",
    about: "part headerCell",
    fixture: fixture("DataGrid", { store: orderedGrid }),
    assert: ({ container }) => {
      expect(container.querySelectorAll("thead button")).toHaveLength(0);
    },
    status: "holds",
  },
];
