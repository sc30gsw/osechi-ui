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
    columns: [
      { id: "name", accessorKey: "name", header: "Name", filterFn: () => true },
      { id: "note", header: "Note" },
      { id: "amount", accessorFn: () => 2, header: "Amount", filterFn: () => true },
    ],
    size: "lg",
    withGlobalFilter: true,
    withRowSelection: true,
    pageSize: 1,
    tableOptions: {
      initialState: {
        columnFilters: [
          { id: "name", value: { operator: "contains", value: "a" } },
          { id: "amount", value: { operator: "gt", value: 1 } },
        ],
        rowSelection: { "0": true, "1": true },
      },
    },
  }) as unknown as Store;
}

export const twoRowsSelected = madeFromLibrary<Store>(twoSelectedIn);

const optionParts = [
  "filterOptions",
  "filterOption",
  "filterOptionLabel",
  "filterOptionCount",
] as const;
const unseenInATextFilter = ["filterChipDropdown", ...optionParts] as const;
const unseenInASelectFilter = [
  ...unseenInATextFilter,
  "filterChipOperator",
  "filterOptionsEmpty",
] as const;
const unseenInAToggleFilter = [
  "filterChipClear",
  "filterChipDropdown",
  "filterChipOperator",
  "filterChipValue",
] as const;

const members = {
  DataGridToolbar: { part: "toolbar", parts: ["root"], children: "Tools" },
  DataGridGlobalFilter: { part: "global-filter", parts: ["root"], children: undefined },
  DataGridClearFilters: { part: "clear-filters", parts: ["root"], children: "None" },
  DataGridFilterChip: {
    part: "filter-chip",
    parts: [
      "root",
      "filterChipClear",
      "filterChipControl",
      "filterChipLabel",
      "filterChipOperator",
      "filterChipValue",
      "filterChipDropdown",
    ],
    elsewhere: ["filterChipDropdown"],
    props: { label: "Name", operator: "is", value: "Ada", onClear: () => {} },
    children: undefined,
  },
  DataGridSelectFilter: {
    part: "select-filter",
    parts: [
      "root",
      "filterChipClear",
      "filterChipControl",
      "filterChipLabel",
      "filterChipValue",
      ...unseenInASelectFilter,
    ],
    elsewhere: unseenInASelectFilter,
    props: { column: "name" },
    children: undefined,
  },
  DataGridNumberFilter: {
    part: "number-filter",
    parts: [
      "root",
      "filterChipClear",
      "filterChipControl",
      "filterChipLabel",
      "filterChipOperator",
      "filterChipValue",
      "filterChipDropdown",
    ],
    elsewhere: ["filterChipDropdown"],
    props: { column: "amount" },
    children: undefined,
  },
  DataGridTextFilter: {
    part: "text-filter",
    parts: [
      "root",
      "filterChipClear",
      "filterChipControl",
      "filterChipLabel",
      "filterChipOperator",
      "filterChipValue",
      ...unseenInATextFilter,
    ],
    elsewhere: unseenInATextFilter,
    props: { column: "name" },
    children: undefined,
  },
  DataGridToggleFilter: {
    part: "toggle-filter",
    parts: ["root", "filterChipControl", "filterChipLabel", ...unseenInAToggleFilter],
    elsewhere: unseenInAToggleFilter,
    props: { column: "name" },
    children: undefined,
  },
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

const memberOf = (name: Member, props: Props = {}): Fixture => {
  const member: { readonly props?: Props; readonly children: Children | undefined } = members[name];
  return unbuilt(name, { ...member.props, ...props }, member.children);
};

const inAGrid = (name: Member, props: Props): Fixture =>
  unbuilt("DataGrid", { store: twoRowsSelected }, [memberOf(name, props)]);

function entriesOf(name: Member): MemberEntry[] {
  const member: {
    readonly part: string;
    readonly parts: readonly string[];
    readonly elsewhere?: readonly string[];
  } = members[name];
  const { part, parts, elsewhere = [] } = member;
  const idOf = (area: string) => `DataGrid.${part}-${area}` as ContractId;
  const suite = memberSuite({
    component: name,
    id: idOf,
    reference: { ...aMember, parts },
    partsElsewhere: elsewhere,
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

const allOfThem: Children = names.map((name) => memberOf(name));

export const dataGridMembers: readonly MemberEntry[] = [
  ...names.flatMap(entriesOf),
  {
    id: "DataGrid.members.carried",
    says: "DataGrid: classes and styles name the toolbar, the search, the count of rows, the chips of the filters with their parts and the button that clears them, the footer with its parts, the selection bar with its parts and the button that clears",
    about: "every part",
    fixture: fixture(
      "DataGrid",
      {
        store: twoRowsSelected,
        classes: {
          toolbar: "mine",
          rowCount: "mine",
          selectionBarClose: "mine",
          filterChipControl: "mine",
          footerPages: "mine",
        },
        styles: {
          globalFilter: { opacity: 0.5 },
          clearFilters: { opacity: 0.5 },
          selectionBarCount: { opacity: 0.5 },
        },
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
          ["filterChipControl", "footerPages", "rowCount", "selectionBarClose", "toolbar"].map(
            (part) => `osechi-DataGrid-${part}`,
          ),
        ),
      );
      expect(partsOf('[style*="opacity"]')).toEqual(
        new Set(
          ["clearFilters", "globalFilter", "selectionBarCount"].map(
            (part) => `osechi-DataGrid-${part}`,
          ),
        ),
      );
    },
    status: "holds",
  },
];
