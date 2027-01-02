import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import { twoSelected } from "#/tests/two-selected.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const columns = [
  { id: "__select__" },
  { id: "__rowNumber__" },
  { id: "name", accessorKey: "name", header: "Name", enableSorting: true },
] as never;

const aMember = {
  booleanAttribute: "hidden",
  takesDisplay: true,
  polymorphic: false,
  carrier: "DataGrid",
  carrierProps: {
    get store() {
      return twoSelected();
    },
  },
} as const;

export const dataGridFixtures = {
  DataGrid: {
    outOfAnAgentsReach: "a button of the data grid",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    partsMissingFromServerMarkup: [
      "dragHandle",
      "expandIcon",
      "expandedRow",
      "treeIndent",
      "treeGuide",
      "treeToggle",
      "treeLabel",
      "selectionCheckbox",
      "resizeHandle",
      "resizeGuide",
      "toolbar",
      "globalFilter",
      "rowCount",
      "selectionBar",
      "selectionBarCount",
      "selectionBarClose",
      "clearSelection",
      "footer",
      "footerStatus",
      "footerPageSize",
      "footerPagination",
      "footerPages",
    ],
    drawnBy: { selectionControl: { component: "Checkbox", part: "input" } },
    elementProps: { children: true, emptyState: true },
    props: {
      data: [],
      columns,
      children: "Content",
      emptyState: "Nobody",
      tableLayout: "auto",
      withScrollArea: false,
    },
  },
  DataGridClearSelection: {
    outOfAnAgentsReach: "a button of the data grid",
    ...aMember,
    tag: "button",
    elementProps: { children: true },
    props: { children: "Content" },
  },
  DataGridGlobalFilter: { ...aMember, tag: "div", elementProps: {}, props: {} },
  DataGridFooter: {
    ...aMember,
    tag: "div",
    elementProps: { children: true },
    props: { children: undefined },
    drawnBy: { footerPages: "Pagination" },
    outOfAnAgentsReach: "a list that opens",
  },
  DataGridRowCount: { ...aMember, tag: "span", elementProps: {}, props: {} },
  DataGridSelectionBar: {
    ...aMember,
    tag: "div",
    elementProps: { children: true },
    props: { children: "Content" },
    drawnBy: { selectionBarClose: "CloseButton" },
  },
  DataGridToolbar: {
    ...aMember,
    tag: "div",
    elementProps: { children: true },
    props: { children: "Content" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dataGridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
