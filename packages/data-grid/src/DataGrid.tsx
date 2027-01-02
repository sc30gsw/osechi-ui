import type { OsechiColor, ScrollAreaProps } from "@osechi/core";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  sizeMod,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import { children, createMemo, merge, Show, untrack } from "solid-js";
import { autosizeColumns } from "#/src/autosize-columns.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { dataGridVariables } from "#/src/DataGrid.variables.ts";
import { DataGridClearSelection } from "#/src/DataGridClearSelection.tsx";
import { DataGridGlobalFilter } from "#/src/DataGridGlobalFilter.tsx";
import { DataGridClearFilters } from "#/src/DataGridClearFilters.tsx";
import { DataGridFilterChip } from "#/src/DataGridFilterChip.tsx";
import { DataGridNumberFilter } from "#/src/DataGridNumberFilter.tsx";
import { DataGridSelectFilter } from "#/src/DataGridSelectFilter.tsx";
import { DataGridTextFilter } from "#/src/DataGridTextFilter.tsx";
import { DataGridToggleFilter } from "#/src/DataGridToggleFilter.tsx";
import { DataGridFooter } from "#/src/DataGridFooter.tsx";
import { DataGridRowCount } from "#/src/DataGridRowCount.tsx";
import { DataGridSelectionBar } from "#/src/DataGridSelectionBar.tsx";
import { DataGridToolbar } from "#/src/DataGridToolbar.tsx";
import { createColumnResize, resizableLeaves } from "#/src/internal-column-resize.ts";
import { createGridAttributes, type GridFeatureProps } from "#/src/internal-attributes.ts";
import type { DataGridSubPart } from "#/src/internal-data-grid-context.ts";
import { createGridControls } from "#/src/internal-grid-controls.ts";
import { FloatingPiece, GridPieces, InTheGrid } from "#/src/internal-grid-frame.tsx";
import { gridLook } from "#/src/internal-grid-look.tsx";
import { labelOf, type WrittenLabel } from "#/src/internal-labels.ts";
import { HeaderRows } from "#/src/internal-header-rows.tsx";
import type { SortIcons } from "#/src/internal-header-cell.tsx";
import { GridColumns } from "#/src/internal-grid-columns.tsx";
import { GridScroller } from "#/src/internal-grid-scroller.tsx";
import { isFiltered } from "#/src/internal-filtering.ts";
import { treeColumnOf } from "#/src/internal-expansion.ts";
import { lastIdsOf } from "#/src/internal-tree-cell.tsx";
import { createKeptFocus } from "#/src/internal-kept-focus.ts";
import { createRowOrder } from "#/src/internal-row-order.ts";
import {
  columnPinsOf,
  headerRowsOf,
  rowSectionsOf,
  rowsOnEarlierPages,
} from "#/src/internal-pinning.ts";
import { Rows } from "#/src/internal-rows.tsx";
import { createStickyLayout } from "#/src/internal-sticky-layout.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { uncoverFocused } from "#/src/internal-uncovered-focus.ts";
import type { UtilityLook } from "#/src/internal-utility-cell.tsx";
import { widthOfAll } from "#/src/internal-utility-columns.ts";
import type {
  DataGridColumnDef,
  DataGridEmptyStatePayload,
  DataGridExpandedRowPayload,
  DataGridHeader,
  DataGridLabels,
  DataGridSize,
  DataGridStore,
} from "#/src/types.ts";

const styles = {
  root: gridLook.root,
  frame: gridLook.frame,
  scrollContainer: gridLook.scrollContainer,
  table: gridLook.table,
  thead: gridLook.thead,
  tbody: gridLook.tbody,
  tr: gridLook.tr,
  th: gridLook.th,
  headerCell: gridLook.headerCell,
  headerLabel: gridLook.headerLabel,
  sortIcon: gridLook.sortIcon,
  resizeHandle: gridLook.resizeHandle,
  resizeGuide: gridLook.resizeGuide,
  td: gridLook.td,
  selectAllCheckbox: gridLook.selectAllCheckbox,
  selectionCheckbox: gridLook.selectionCheckbox,
  selectionControl: gridLook.selectionControl,
  dragHandle: gridLook.dragHandle,
  rowNumber: gridLook.rowNumber,
  expandIcon: gridLook.expandIcon,
  expandedRow: gridLook.expandedRow,
  treeIndent: gridLook.treeIndent,
  treeGuide: gridLook.treeGuide,
  treeToggle: gridLook.treeToggle,
  treeLabel: gridLook.treeLabel,
  emptyState: gridLook.emptyState,
};

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGrid: DataGridProps;
  }
}

export type DataGridProps<Data extends RowData = RowData> = ElementProps<
  "div",
  typeof styles,
  {
    /** `DataGrid.Toolbar` and `DataGrid.SelectionBar`, and what stands under the rows. */
    children?: JSX.Element;
    /** The state to show, from `createDataGrid`. Without it the grid makes its own from `data` and `columns`. */
    store?: DataGridStore<Data> | undefined;
    /** The records, for a grid with no `store`. */
    data?: readonly Data[];
    /** The columns, for a grid with no `store`. */
    columns?: readonly DataGridColumnDef<Data>[];
    /** The size of the rows and of the text, over the one of `store`. */
    size?: DataGridSize;
    /** Draws a line around the grid, on unless `false`. */
    withTableBorder?: boolean;
    /** Draws a line between the rows, on unless `false`. `subtle` draws a fainter one, which keeps its own colour. */
    withRowBorders?: boolean | "subtle";
    /** Draws a line between the columns. `data` leaves it out beside the boxes and the row numbers. */
    withColumnBorders?: boolean | "data";
    /** The corners of the grid: a key of the `radius` scale, a number of pixels or any CSS length. */
    radius?: VariableProp<typeof dataGridVariables, "data-grid-radius">;
    /** Keeps the header in view while the rows scroll under it. Give `height` too, or nothing scrolls inside the grid. */
    stickyHeader?: boolean;
    /** How far below the top of the grid the header of `stickyHeader` stays. */
    stickyHeaderOffset?: VariableProp<typeof dataGridVariables, "data-grid-sticky-header-offset">;
    /** The colour of every line of the grid, but the `subtle` ones between the rows: a palette, a palette's shade or any CSS colour. */
    borderColor?: OsechiColor;
    /** Fills every other row, from the first row with `odd` or `true` and from the second with `even`. */
    striped?: boolean | "odd" | "even";
    /** The colour of the rows `striped` fills: a palette, a palette's shade or any CSS colour. */
    stripedColor?: OsechiColor;
    /** Fills the row that the pointer is over. */
    highlightOnHover?: boolean;
    /** The colour of the row `highlightOnHover` fills: a palette, a palette's shade or any CSS colour. */
    highlightOnHoverColor?: OsechiColor;
    /** Gives every digit the same width, so that the numbers of a column line up. */
    tabularNums?: boolean;
    /** With `fixed` the `size` of each column sets its width and the last one takes the rest. With `auto` the content sets them. */
    tableLayout?: "fixed" | "auto";
    /** What a cell of a row does with text wider than it: ends it with an ellipsis, wraps it or cuts it. A header always ends it with an ellipsis. */
    textOverflow?: "ellipsis" | "wrap" | "clip";
    /** Shown in one cell over all columns while there are no rows. A function receives the number of records, or `rowCount` when it is given, and the table. */
    emptyState?: JSX.Element | ((payload: DataGridEmptyStatePayload<Data>) => JSX.Element);
    /** When a sortable column shows the icon of no sort: under the pointer and with keyboard focus, or `always`. */
    sortIndicator?: "hover" | "always";
    /** Where the sort icon stands: at the far edge of the header, or `inline` beside its label. */
    sortIndicatorPosition?: "trailing" | "inline";
    /** Adds a resize handle to the last visible column when column resizing is enabled, keeping a fill column after it in `fixed` layout. */
    withLastColumnResizing?: boolean;
    /** How far over, under and before a box a press still counts, up to the edge of its cell. 8 pixels unless given. `0` leaves the least size that a finger needs. */
    selectionHitArea?: VariableProp<typeof dataGridVariables, "data-grid-selection-hit-area">;
    /** The names of the boxes and the header of the row numbers, for another language. */
    labels?: Partial<DataGridLabels>;
    /** What an open row shows under itself, over all columns. Called with the row, in a grid whose rows can open and are no tree. Read `payload.row` where you show it, instead of taking it apart, so that a change of the record keeps what is open. */
    renderExpandedRow?: (payload: DataGridExpandedRowPayload<Data>) => JSX.Element;
    /** Draws lines from a row of a tree to the rows under it, on unless `false`. */
    withTreeLines?: boolean;
    /** Fills an open row and what it shows with the colour of `striped`, with no line between them. */
    withTintedExpandedRows?: boolean;
    /** The height of the rows and the header together, which then scroll inside the grid. `h` and `mah` cut the rows off instead. */
    height?: VariableProp<typeof dataGridVariables, "data-grid-height">;
    /** The least height of the rows and the header together. */
    minHeight?: VariableProp<typeof dataGridVariables, "data-grid-min-height">;
    /** Scrolls in a ScrollArea, on unless `false`, which leaves the scrollbars of the browser. */
    withScrollArea?: boolean;
    /** The props of the ScrollArea, over the ones the grid gives it. */
    scrollAreaProps?: ScrollAreaProps;
  } & SortIcons &
    GridFeatureProps<Data>,
  DataGridSubPart
>;

type FixedProps = Parameters<ReturnType<typeof withProps<DataGridProps>>>[0];

type FixedDataGrid = {
  <Data extends RowData>(props: DataGridProps<Data>): JSX.Element;
  extend: typeof extend<DataGridProps>;
  withProps: (fixed: FixedProps) => FixedDataGrid;
  ClearFilters: typeof DataGridClearFilters;
  FilterChip: typeof DataGridFilterChip;
  NumberFilter: typeof DataGridNumberFilter;
  SelectFilter: typeof DataGridSelectFilter;
  TextFilter: typeof DataGridTextFilter;
  ToggleFilter: typeof DataGridToggleFilter;
  Toolbar: typeof DataGridToolbar;
  GlobalFilter: typeof DataGridGlobalFilter;
  Footer: typeof DataGridFooter;
  RowCount: typeof DataGridRowCount;
  SelectionBar: typeof DataGridSelectionBar;
  ClearSelection: typeof DataGridClearSelection;
};

const defaults = defaultsOf<DataGridProps>(dataGridVariables)({
  withTableBorder: true,
  withRowBorders: true,
  tableLayout: "fixed",
  textOverflow: "ellipsis",
  sortIndicator: "hover",
  sortIndicatorPosition: "trailing",
  withScrollArea: true,
  withTreeLines: true,
});

function rowBordersOf(borders: DataGridProps["withRowBorders"]): string | undefined {
  if (!borders) return undefined;
  return borders === "subtle" ? "subtle" : "all";
}

function isStriped(striped: DataGridProps["striped"], index: number): boolean {
  if (!striped) return false;
  return (striped === "even") === (index % 2 === 1);
}

export function DataGrid<Data extends RowData>(rawProps: DataGridProps<Data>) {
  const props = withDefaults(defaults, rawProps);
  const own = props as DataGridProps<Data>;
  const theme = useTheme();
  const store = createMemo(
    () =>
      own.store ??
      createDataGrid<Data>({ data: () => own.data ?? [], columns: () => own.columns ?? [] }),
  );
  const table = () => store().table;
  const leaves = createMemo(() => [
    ...table().getStartVisibleLeafColumns(),
    ...table().getCenterVisibleLeafColumns(),
    ...table().getEndVisibleLeafColumns(),
  ]);
  const size = () => props.size ?? store().size;
  const isFixed = () => props.tableLayout !== "auto";
  const hasColumnWidths = () => isFixed() || store().withColumnResizing;
  const withLastColumnResizeBuffer = createMemo(
    () =>
      Boolean(props.withLastColumnResizing) &&
      store().withColumnResizing &&
      isFixed() &&
      Boolean(leaves().at(-1)?.getCanResize()),
  );
  const resizesLast = () =>
    isFixed() ? withLastColumnResizeBuffer() : Boolean(props.withLastColumnResizing);
  const tree = createMemo(() => {
    const columnId = treeColumnOf(store(), leaves());
    return columnId === undefined
      ? undefined
      : { columnId, lastIds: props.withTreeLines === false ? undefined : lastIdsOf(table()) };
  });
  const pins = createMemo(() => columnPinsOf(store()));
  const headerRows = createMemo(() => headerRowsOf(table(), pins().size > 0));
  let scroller: HTMLDivElement | undefined;
  let viewport: HTMLDivElement | undefined;
  let region: HTMLTableElement | undefined;
  const asStored = createMemo(() => rowSectionsOf(store()));
  const order = createRowOrder<Data>({
    store,
    rows: () => asStored().center,
    region: () => region,
    labels: () => props.labels,
  });
  const sections = createMemo(() => ({ ...asStored(), center: order.rows() }));
  const rows = createMemo(() => {
    const { top, center, bottom } = sections();
    return top.length + bottom.length > 0 ? [...top, ...center, ...bottom] : center;
  });
  createKeptFocus(() => region, rows);
  const isPinning = () => pins().size > 0 || store().withRowPinning;
  const layout = createStickyLayout({
    isNeeded: () => Boolean(props.stickyHeader) || isPinning(),
    region: () => region,
    viewport: () => (untrack(() => props.withScrollArea) ? viewport : scroller),
    sections: createMemo(() =>
      [
        props.withScrollArea ? "area" : "native",
        sections().top.length > 0 ? "top" : "",
        sections().bottom.length > 0 ? "bottom" : "",
      ].join(" "),
    ),
  });
  const resize = createColumnResize({ store, scroller: () => scroller });
  const fit = (header: DataGridHeader<Data>) => {
    if (!region) return;
    autosizeColumns(table(), region, {
      columnIds: resizableLeaves(header).map((column) => column.id),
    });
  };
  const attributes = createGridAttributes<Data>({
    expandsRows: () => store().withRowExpansion,
    order,
    props: own,
    rows,
  });
  const hasRows = createMemo(() => rows().length > 0);
  const emptyState = children(() => {
    if (hasRows()) return undefined;
    const given = own.emptyState;
    if (typeof given !== "function") return given;
    return given({
      rowCount: table().options.rowCount ?? table().getCoreRowModel().rows.length,
      filteredRowCount: table().getFilteredRowModel().rows.length,
      isFiltered: isFiltered(table()),
      table: table(),
    });
  });
  const { root, part } = createParts(dataGridVariables, styles, props, {
    keep: [
      "borderColor",
      "children",
      "columns",
      "data",
      "expandOnRowClick",
      "emptyState",
      "getRowProps",
      "height",
      "highlightOnHover",
      "highlightOnHoverColor",
      "labels",
      "minHeight",
      "onCellClick",
      "onRowClick",
      "onRowDoubleClick",
      "radius",
      "renderExpandedRow",
      "scrollAreaProps",
      "selectOnRowClick",
      "selectionHitArea",
      "size",
      "sortIndicator",
      "sortIndicatorPosition",
      "sortedIcon",
      "stickyHeader",
      "stickyHeaderOffset",
      "store",
      "striped",
      "stripedColor",
      "tableLayout",
      "tabularNums",
      "textOverflow",
      "unsortedIcon",
      "withColumnBorders",
      "withLastColumnResizing",
      "withRowBorders",
      "withScrollArea",
      "withTableBorder",
      "withTintedExpandedRows",
      "withTreeLines",
    ],
    variables: {
      "data-grid-border-color": "borderColor",
      "data-grid-height": "height",
      "data-grid-hover-color": "highlightOnHoverColor",
      "data-grid-min-height": "minHeight",
      "data-grid-radius": "radius",
      "data-grid-selection-hit-area": "selectionHitArea",
      "data-grid-sticky-header-offset": "stickyHeaderOffset",
      "data-grid-striped-color": "stripedColor",
    },
    mod: () => [
      sizeMod(size()),
      {
        overflowEnd: layout().end,
        overflowStart: layout().start,
        lastColumnResizeBuffer: withLastColumnResizeBuffer(),
        sortIndicator: props.sortIndicator,
        sortIndicatorPosition: props.sortIndicatorPosition,
        rowBorders: rowBordersOf(props.withRowBorders),
        stickyHeader: props.stickyHeader,
        tabularNums: props.tabularNums,
        textOverflow: props.textOverflow,
        withColumnBorders: props.withColumnBorders,
        tintedExpandedRows: props.withTintedExpandedRows,
        withTableBorder: props.withTableBorder,
      },
    ],
  });
  const utilityLook: UtilityLook = {
    get labels() {
      return props.labels;
    },
    part,
    get unstyled() {
      return props.unstyled;
    },
  };
  const rowsLook = {
    attributes,
    get highlightsHovered() {
      return props.highlightOnHover;
    },
    isStriped: () => false,
    look: utilityLook,
    numberOf: () => undefined,
    order,
    get panel() {
      return store().withRowExpansion && !store().withTreeData ? own.renderExpandedRow : undefined;
    },
    part,
    get pins() {
      return pins();
    },
    get pinsHoldWidths() {
      return !isFixed();
    },
    get tree() {
      return tree();
    },
    get withBuffer() {
      return withLastColumnResizeBuffer();
    },
  };
  const numberBefore = createMemo(() => rowsOnEarlierPages(store()), { lazy: true });
  const stickyVariables = () => {
    if (!props.stickyHeader && !isPinning()) return {};
    const { head, top, bottom } = layout();
    const widthOfSide = (side: "start" | "end") =>
      widthOfAll(leaves().filter(({ id }) => pins().get(id)?.side === side));
    return {
      "--data-grid-top-inset": props.stickyHeader
        ? `calc(var(--data-grid-sticky-header-offset) + ${head}px)`
        : undefined,
      "--data-grid-top-height": `${top}px`,
      "--data-grid-bottom-height": `${bottom}px`,
      "--data-grid-start-width": widthOfSide("start"),
      "--data-grid-end-width": widthOfSide("end"),
    };
  };
  const guide = part("resizeGuide");
  const controls = createGridControls(store);
  return (
    <InTheGrid
      given={props.children}
      value={merge(controls, {
        label: (name: WrittenLabel) => labelOf(props.labels, name),
        carried: carrierOf<DataGridSubPart>("DataGrid", props, theme, { passesUnstyled: true }),
      })}
    >
      {(slots) => (
        <div
          {...root}
          data-floating-bar={slots.floating}
          data-selection-bar-visible={
            slots.hasSelectionBar && controls.selectedCount > 0 ? "" : undefined
          }
        >
          <div {...part("frame")}>
            <GridPieces slots={slots}>
              <div
                ref={(element) => {
                  scroller = element;
                }}
                {...part("scrollContainer")}
                data-native={props.withScrollArea ? undefined : ""}
              >
                <GridScroller
                  inScrollArea={props.withScrollArea}
                  limitsHeight={props.height !== undefined}
                  scrollAreaProps={props.scrollAreaProps}
                  unstyled={props.unstyled}
                  viewportRef={(element) => {
                    viewport = element;
                  }}
                >
                  <table
                    ref={(element) => {
                      region = element;
                    }}
                    {...part("table", () => ({
                      style: {
                        "min-width": hasColumnWidths() ? widthOfAll(leaves()) : undefined,
                        ...stickyVariables(),
                      },
                    }))}
                    onFocusIn={(event) => {
                      if (props.stickyHeader || isPinning()) uncoverFocused(event);
                    }}
                    data-layout={props.tableLayout}
                  >
                    <Show when={hasColumnWidths()}>
                      <GridColumns
                        columns={leaves()}
                        fillLast={isFixed() && !withLastColumnResizeBuffer()}
                        withBuffer={withLastColumnResizeBuffer()}
                      />
                    </Show>
                    <thead {...part("thead")} data-sticky={props.stickyHeader ? "" : undefined}>
                      <HeaderRows
                        groups={headerRows()}
                        icons={props}
                        look={utilityLook}
                        part={part}
                        pins={pins()}
                        pinsHoldWidths={!isFixed()}
                        resize={resize}
                        resizesLast={resizesLast()}
                        withBuffer={withLastColumnResizeBuffer()}
                        onFit={fit}
                      />
                    </thead>
                    <Show when={sections().top.length > 0}>
                      <tbody {...part("tbody")} data-pinned="top">
                        <Rows {...rowsLook} rows={sections().top} firstIndex={0} section="top" />
                      </tbody>
                    </Show>
                    <tbody
                      {...part("tbody")}
                      data-after-pinned={sections().top.length > 0 ? "" : undefined}
                      data-before-pinned={sections().bottom.length > 0 ? "" : undefined}
                    >
                      <Rows
                        {...rowsLook}
                        rows={sections().center}
                        firstIndex={sections().top.length}
                        numberOf={(index) => numberBefore() + index + 1}
                        isStriped={(index) => isStriped(props.striped, index)}
                        fallback={
                          <Show when={!hasRows() && rendersSomething(emptyState())}>
                            <tr {...part("tr")} data-empty-row="">
                              <td
                                {...part("td")}
                                colspan={leaves().length + (withLastColumnResizeBuffer() ? 1 : 0)}
                              >
                                <div {...part("emptyState")}>{emptyState()}</div>
                              </td>
                            </tr>
                          </Show>
                        }
                      />
                    </tbody>
                    <Show when={sections().bottom.length > 0}>
                      <tbody {...part("tbody")} data-pinned="bottom">
                        <Rows
                          {...rowsLook}
                          rows={sections().bottom}
                          firstIndex={sections().top.length + sections().center.length}
                          section="bottom"
                        />
                      </tbody>
                    </Show>
                  </table>
                </GridScroller>
              </div>
              <Show when={resize.held()}>
                <div ref={resize.guideRef} {...guide} />
              </Show>
            </GridPieces>
          </div>
          <FloatingPiece slots={slots} unstyled={props.unstyled} />
        </div>
      )}
    </InTheGrid>
  );
}

DataGrid.Toolbar = DataGridToolbar;
DataGrid.GlobalFilter = DataGridGlobalFilter;
DataGrid.ClearFilters = DataGridClearFilters;
DataGrid.FilterChip = DataGridFilterChip;
DataGrid.NumberFilter = DataGridNumberFilter;
DataGrid.SelectFilter = DataGridSelectFilter;
DataGrid.TextFilter = DataGridTextFilter;
DataGrid.ToggleFilter = DataGridToggleFilter;
DataGrid.Footer = DataGridFooter;
DataGrid.RowCount = DataGridRowCount;
DataGrid.SelectionBar = DataGridSelectionBar;
DataGrid.ClearSelection = DataGridClearSelection;
DataGrid.classes = {
  root: stableClass("DataGrid", "root"),
  frame: stableClass("DataGrid", "frame"),
  scrollContainer: stableClass("DataGrid", "scrollContainer"),
  table: stableClass("DataGrid", "table"),
  thead: stableClass("DataGrid", "thead"),
  tbody: stableClass("DataGrid", "tbody"),
  tr: stableClass("DataGrid", "tr"),
  th: stableClass("DataGrid", "th"),
  headerCell: stableClass("DataGrid", "headerCell"),
  headerLabel: stableClass("DataGrid", "headerLabel"),
  sortIcon: stableClass("DataGrid", "sortIcon"),
  resizeHandle: stableClass("DataGrid", "resizeHandle"),
  resizeGuide: stableClass("DataGrid", "resizeGuide"),
  td: stableClass("DataGrid", "td"),
  selectAllCheckbox: stableClass("DataGrid", "selectAllCheckbox"),
  selectionCheckbox: stableClass("DataGrid", "selectionCheckbox"),
  selectionControl: stableClass("DataGrid", "selectionControl"),
  dragHandle: stableClass("DataGrid", "dragHandle"),
  rowNumber: stableClass("DataGrid", "rowNumber"),
  expandIcon: stableClass("DataGrid", "expandIcon"),
  expandedRow: stableClass("DataGrid", "expandedRow"),
  treeIndent: stableClass("DataGrid", "treeIndent"),
  treeGuide: stableClass("DataGrid", "treeGuide"),
  treeToggle: stableClass("DataGrid", "treeToggle"),
  treeLabel: stableClass("DataGrid", "treeLabel"),
  emptyState: stableClass("DataGrid", "emptyState"),
  toolbar: stableClass("DataGrid", "toolbar"),
  globalFilter: stableClass("DataGrid", "globalFilter"),
  rowCount: stableClass("DataGrid", "rowCount"),
  clearFilters: stableClass("DataGrid", "clearFilters"),
  filterChip: stableClass("DataGrid", "filterChip"),
  filterChipControl: stableClass("DataGrid", "filterChipControl"),
  filterChipLabel: stableClass("DataGrid", "filterChipLabel"),
  filterChipOperator: stableClass("DataGrid", "filterChipOperator"),
  filterChipValue: stableClass("DataGrid", "filterChipValue"),
  filterChipClear: stableClass("DataGrid", "filterChipClear"),
  filterChipDropdown: stableClass("DataGrid", "filterChipDropdown"),
  footer: stableClass("DataGrid", "footer"),
  footerStatus: stableClass("DataGrid", "footerStatus"),
  footerPageSize: stableClass("DataGrid", "footerPageSize"),
  footerPagination: stableClass("DataGrid", "footerPagination"),
  footerPages: stableClass("DataGrid", "footerPages"),
  selectionBar: stableClass("DataGrid", "selectionBar"),
  selectionBarCount: stableClass("DataGrid", "selectionBarCount"),
  selectionBarClose: stableClass("DataGrid", "selectionBarClose"),
  clearSelection: stableClass("DataGrid", "clearSelection"),
};
DataGrid.extend = extend<DataGridProps>;
DataGrid.withProps = withProps(DataGrid) as (fixed: FixedProps) => FixedDataGrid;
