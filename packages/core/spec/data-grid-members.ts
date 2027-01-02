import { expect } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { fixture, madeFromLibrary, unbuilt } from "#/spec/fixtures.ts";
import type { Children, ContractId, Fixture, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

type Store = NonNullable<PropsOf<"DataGrid">["store"]>;

export function twoSelectedIn(library: object): Store {
  const { createDataGrid } = library as Pick<LibraryExports, "createDataGrid">;
  return createDataGrid({
    data: [{ name: "Ada" }, { name: "Bo" }, { name: "Cy" }],
    columns: [{ id: "name", accessorKey: "name", header: "Name" }],
    size: "lg",
    withGlobalFilter: true,
    withRowSelection: true,
    pageSize: 1,
    tableOptions: { initialState: { rowSelection: { "0": true, "1": true } } },
  }) as unknown as Store;
}

export const twoRowsSelected = madeFromLibrary<Store>(twoSelectedIn);

const members = {
  DataGridToolbar: { part: "toolbar", parts: ["root"], children: "Tools" },
  DataGridGlobalFilter: { part: "global-filter", parts: ["root"], children: undefined },
  DataGridFooter: {
    part: "footer",
    parts: ["root", "footerStatus", "footerPageSize", "footerPagination", "footerPages"],
    children: undefined,
  },
  DataGridRowCount: { part: "row-count", parts: ["root"], children: undefined },
  DataGridSelectionBar: {
    part: "selection-bar",
    parts: ["root", "selectionBarCount", "selectionBarClose"],
    children: "Move",
  },
  DataGridClearSelection: { part: "clear-selection", parts: ["root"], children: "None" },
} as const;

type Member = keyof typeof members;

const names = Object.keys(members) as Member[];

const aMember = {
  props: [],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Omit<Reference, "parts">;

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const inAGrid = (name: Member, props: Props): Fixture =>
  unbuilt("DataGrid", { store: twoRowsSelected }, [unbuilt(name, props, members[name].children)]);

function entriesOf(name: Member): MemberEntry[] {
  const { part, parts } = members[name];
  const idOf = (area: string) => `DataGrid.${part}-${area}` as ContractId;
  const suite = memberSuite({
    component: name,
    id: idOf,
    reference: { ...aMember, parts },
    fixture: (props) => inAGrid(name, props),
    statuses,
  });
  return [
    ...suite.map((entry) => onMember(name, [name], entry)),
    outsideItsRoot(
      name,
      `DataGrid.${name.slice("DataGrid".length)}`,
      "DataGrid",
      idOf("context.outside"),
    ),
  ];
}

const allOfThem: Children = names.map((name) => unbuilt(name, {}, members[name].children));

export const dataGridMembers: readonly MemberEntry[] = [
  ...names.flatMap(entriesOf),
  {
    id: "DataGrid.members.carried",
    says: "DataGrid: classes and styles name the toolbar, the search, the count of rows, the footer with its parts, the selection bar with its parts and the button that clears",
    about: "every part",
    fixture: fixture(
      "DataGrid",
      {
        store: twoRowsSelected,
        classes: {
          toolbar: "mine",
          rowCount: "mine",
          selectionBarClose: "mine",
          footerPages: "mine",
        },
        styles: { globalFilter: { opacity: 0.5 }, selectionBarCount: { opacity: 0.5 } },
      },
      allOfThem,
    ),
    assert: ({ root }) => {
      const partsOf = (selector: string) =>
        new Set(
          [...root.querySelectorAll(selector)].map(({ classList }) =>
            [...classList].find((each) => each.startsWith("osechi-DataGrid-")),
          ),
        );
      expect(partsOf(".mine")).toEqual(
        new Set(
          ["footerPages", "rowCount", "selectionBarClose", "toolbar"].map(
            (part) => `osechi-DataGrid-${part}`,
          ),
        ),
      );
      expect(partsOf('[style*="opacity"]')).toEqual(
        new Set(["globalFilter", "selectionBarCount"].map((part) => `osechi-DataGrid-${part}`)),
      );
    },
    status: "holds",
  },
];
