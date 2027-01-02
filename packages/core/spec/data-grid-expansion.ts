import { expect } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { computed, fixture, madeFromLibrary } from "#/spec/fixtures.ts";
import type { FunctionEntry, PropsOf } from "#/spec/format.ts";

type Store = NonNullable<PropsOf<"DataGrid">["store"]>;

type Unit = { readonly name: string; readonly units?: readonly Unit[] };

const units: readonly Unit[] = [
  { name: "Sales", units: [{ name: "East" }, { name: "West" }] },
  { name: "Law" },
];

type Library = Pick<LibraryExports, "createDataGrid">;

const unitColumns = [{ id: "name", accessorKey: "name", header: "Name", size: 200 }];

const openGrid = madeFromLibrary<Store>((library) =>
  (library as Library).createDataGrid({
    data: units,
    columns: unitColumns,
    expanded: { "1": true },
  }),
);

const openTree = madeFromLibrary<Store>((library) =>
  (library as Library).createDataGrid<Unit>({
    data: units,
    columns: unitColumns,
    getSubRows: (unit) => unit.units,
    expanded: true,
  }),
);

const aboutTheRow: PropsOf<"DataGrid">["renderExpandedRow"] = (open) => `About ${open.row.id}`;

type Expansion = {
  readonly props: readonly (
    | "expandOnRowClick"
    | "renderExpandedRow"
    | "withTintedExpandedRows"
    | "withTreeLines"
  )[];
  readonly parts: readonly (
    | "expandIcon"
    | "expandedRow"
    | "treeIndent"
    | "treeGuide"
    | "treeToggle"
    | "treeLabel"
  )[];
  readonly variables: readonly [];
  readonly exports: readonly [];
};

type Entry = FunctionEntry<Expansion>;

export const expansionEntries: readonly Entry[] = [
  {
    id: "DataGrid.expansion.panel",
    says: "an open row shows what renderExpandedRow gives in a row of its own under it, and its button says so",
    about: "part expandedRow",
    fixture: fixture("DataGrid", { store: openGrid, renderExpandedRow: aboutTheRow }),
    assert: ({ all, at, container }) => {
      expect(at({ part: "expandedRow" }).textContent).toBe("About 1");
      expect(container.querySelector('[data-row-id="1"] + [data-expanded-row]')).not.toBeNull();
      expect(
        all({ part: "expandIcon" }).map((button) => button.getAttribute("aria-expanded")),
      ).toEqual(["false", "true"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.expansion.render",
    says: "renderExpandedRow is called with each open row, and no row opens a panel without it",
    about: "prop renderExpandedRow",
    fixture: fixture("DataGrid", { store: openGrid }),
    assert: (rendered) => {
      const panels = () => rendered.all({ part: "expandedRow" }).map((panel) => panel.textContent);
      expect(panels()).toEqual([]);
      rendered.update({ renderExpandedRow: aboutTheRow });
      expect(panels()).toEqual(["About 1"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.expansion.press",
    says: "expandOnRowClick marks the rows that a press opens",
    about: "prop expandOnRowClick",
    fixture: fixture("DataGrid", { store: openGrid, expandOnRowClick: true }),
    assert: (rendered) => {
      const marked = () =>
        rendered.container.querySelectorAll("tbody [data-expands-on-press]").length;
      expect(marked()).toBe(2);
      rendered.update({ expandOnRowClick: false });
      expect(marked()).toBe(0);
    },
    status: "holds",
  },
  {
    id: "DataGrid.expansion.icon",
    says: "the button that opens a row fills its cell, so that a press beside the arrow counts",
    about: "part expandIcon",
    fixture: fixture("DataGrid", { store: openGrid }),
    assert: ({ at }) => {
      const button = at({ part: "expandIcon" });
      const cell = button.closest("td");
      expect(button.getBoundingClientRect().width).toBeCloseTo(
        cell?.getBoundingClientRect().width ?? 0,
        0,
      );
    },
    status: "holds",
  },
  {
    id: "DataGrid.expansion.tint",
    says: "withTintedExpandedRows fills an open row with the colour of striped",
    about: "prop withTintedExpandedRows",
    fixture: fixture("DataGrid", {
      store: openGrid,
      renderExpandedRow: aboutTheRow,
      stripedColor: "salmon",
      withTintedExpandedRows: true,
    }),
    assert: (rendered) => {
      const open = rendered.container.querySelector('[data-row-id="1"]');
      const fill = () => open && computed(open, "background-color");
      expect(fill()).toBe("rgb(250, 128, 114)");
      rendered.update({ withTintedExpandedRows: false });
      expect(fill()).not.toBe("rgb(250, 128, 114)");
    },
    status: "holds",
  },
  ...(["treeIndent", "treeToggle", "treeLabel"] as const).map((part): Entry => ({
    id: `DataGrid.tree.${part}`,
    says: `each row of a tree has one ${part} in its first column`,
    about: `part ${part}`,
    fixture: fixture("DataGrid", { store: openTree }),
    assert: ({ all }) => {
      expect(all({ part }).map((each) => each.closest("td")?.dataset["columnId"])).toEqual(
        Array.from({ length: 4 }, () => "name"),
      );
    },
    status: "holds",
  })),
  {
    id: "DataGrid.tree.lines",
    says: "a line joins each row of a tree to the last one under it",
    about: "part treeGuide",
    fixture: fixture("DataGrid", { store: openTree }),
    assert: ({ all }) => {
      expect(all({ part: "treeGuide" }).map(({ dataset }) => dataset["line"])).toEqual([
        "branch",
        "end",
      ]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.tree.without-lines",
    says: "withTreeLines takes the lines of a tree away with false",
    about: "prop withTreeLines",
    fixture: fixture("DataGrid", { store: openTree, withTreeLines: false }),
    assert: (rendered) => {
      expect(rendered.all({ part: "treeGuide" })).toEqual([]);
      rendered.update({ withTreeLines: true });
      expect(rendered.all({ part: "treeGuide" })).toHaveLength(2);
    },
    status: "holds",
  },
];
