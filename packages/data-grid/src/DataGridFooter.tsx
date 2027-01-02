import { Pagination, type PaginationProps, Select, type SelectProps } from "@osechi/core";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, Show, untrack } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import {
  type FooterPagination,
  type FooterStatusFormat,
  footerOf,
  withSize,
} from "#/src/internal-footer.ts";
import { withCounts } from "#/src/internal-labels.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridFooter: DataGridFooterProps;
  }
}

const styles = stylex.create({
  root: {
    "--data-grid-footer-pages-width": {
      default: "max-content",
      '[data-pagination="pages"]': "12rem",
    },
    alignItems: "center",
    color: tokens["--osechi-color-text"],
    columnGap: "0.75rem",
    display: "flex",
    flexWrap: "wrap",
    fontSize: "var(--data-grid-toolbar-font-size)",
    paddingBlock: "0.375rem",
    paddingInline: "0.375rem",
    rowGap: "0.5rem",
  },
  footerStatus: {
    fontVariantNumeric: "tabular-nums",
    minWidth: 0,
    overflow: "hidden",
    paddingInline: "0.25rem",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  footerPageSize: {
    "--input-box-height": "var(--data-grid-toolbar-control-height)",
    "--input-text-size": "var(--data-grid-toolbar-font-size)",
    flexShrink: 0,
    width: "calc(6 * var(--data-grid-toolbar-font-size) + 3rem)",
  },
  footerPagination: {
    alignItems: "center",
    columnGap: "0.5rem",
    display: "flex",
    flexBasis: 0,
    flexGrow: 1,
    fontVariantNumeric: "tabular-nums",
    justifyContent: "flex-end",
    minWidth: "var(--data-grid-footer-pages-width)",
    whiteSpace: "nowrap",
  },
  footerPages: {
    display: "flex",
    flexGrow: { default: null, '[data-layout="responsive"]': 1 },
    justifyContent: "flex-end",
    minWidth: 0,
  },
});

export type DataGridFooterProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Shown in place of the status, the page size and the pages. */
    children?: JSX.Element;
    /** How the status reads: `1–10 of 20`, or with `long` `Showing 1–10 of 20 · 2 selected`. */
    statusFormat?: FooterStatusFormat;
    /** How the user moves between the pages: by their numbers, by `arrows` beside the number of the page, or not at all. With an unknown number of pages `pages` shows arrows. */
    pagination?: FooterPagination;
    /** Leaves the pages out while all rows fit on one, and the page size too when no other size would change that. On unless `false`. */
    hideWithOnePage?: boolean;
    /** Shows the Select of the page size, on unless `false`. */
    withPageSize?: boolean;
    /** The page sizes to choose from, 10, 25, 50 and 100 unless given. The size in use and the one the footer started with are always among them. */
    pageSizeOptions?: readonly number[];
    /** The props of the Select, over the ones the grid gives it. */
    selectProps?: Omit<SelectProps<number>, "data" | "defaultValue" | "store" | "value">;
    /** The props of the Pagination, over the ones the grid gives it. */
    paginationProps?: Omit<PaginationProps, "controller" | "defaultValue" | "total" | "value">;
  }
>;

const usualPageSizes = [10, 25, 50, 100] as const;

const defaults = defaultsOf<DataGridFooterProps>("DataGridFooter")({
  statusFormat: "compact",
  pagination: "pages",
  hideWithOnePage: true,
  withPageSize: true,
});

/** Which rows are on show, the size of a page and the way to the other pages, in a `DataGrid`. */
export function DataGridFooter(rawProps: DataGridFooterProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.Footer");
  const firstSize = untrack(() => grid.pages.pageSize);
  const footer = createMemo(() =>
    footerOf(grid.pages, {
      hideWithOnePage: props.hideWithOnePage,
      pageSizeOptions: withSize(props.pageSizeOptions ?? usualPageSizes, firstSize),
      pagination: props.pagination,
      withPageSize: props.withPageSize,
    }),
  );
  const { root, part } = createParts("DataGridFooter", styles, props, {
    keep: [
      "children",
      "hideWithOnePage",
      "pageSizeOptions",
      "pagination",
      "paginationProps",
      "selectProps",
      "statusFormat",
      "withPageSize",
    ],
    drawnByComponents: ["footerPages"],
    mod: () => ({ pagination: footer().pagination, "status-format": props.statusFormat }),
    carried: grid.carried({
      root: "footer",
      footerStatus: "footerStatus",
      footerPageSize: "footerPageSize",
      footerPagination: "footerPagination",
      footerPages: "footerPages",
    }),
  });
  const given = createMemo(() => props.children);
  const page = () => grid.pages.pageIndex + 1;
  const pageText = () =>
    grid.pages.pageCount === undefined
      ? withCounts(grid.label("footerPageUnknownTotal"), { page: page() })
      : withCounts(grid.label("footerPage"), { page: page(), total: footer().pageCount });
  const shown = () => {
    const { status } = footer();
    if (status.tells === "page") return pageText();
    if (status.tells === "rows") {
      return withCounts(grid.label(status.count === 1 ? "footerRowsOne" : "footerRows"), {
        count: status.count,
      });
    }
    return withCounts(
      grid.label(props.statusFormat === "long" ? "footerRangeLong" : "footerRange"),
      { from: status.from, to: status.to, total: status.total },
    );
  };
  const statusText = () =>
    props.statusFormat === "long" && grid.selectedCount > 0
      ? `${shown()} · ${withCounts(grid.label("footerSelected"), { count: grid.selectedCount })}`
      : shown();
  const optionsOf = (sizes: readonly number[]) =>
    sizes.map((size) => ({
      value: size,
      label: withCounts(grid.label("pageSize"), { count: size }),
    }));
  const isNumbered = () => footer().pagination === "pages";
  const edgeProps: PaginationProps["getControlProps"] = (control) => {
    const names = { previous: "paginationPrevious", next: "paginationNext" } as const;
    return {
      ...(control === "previous" || control === "next"
        ? { "aria-label": grid.label(names[control]) }
        : undefined),
      ...props.paginationProps?.getControlProps?.(control),
    };
  };
  return (
    <div {...root}>
      <Show when={!rendersSomething(given())} fallback={given()}>
        <span {...part("footerStatus")} role="status">
          {statusText()}
        </span>
        <Show when={footer().pageSizes}>
          {(sizes) => (
            <div {...part("footerPageSize")}>
              <Select<number>
                allowDeselect={false}
                aria-label={
                  props.selectProps?.label === undefined ? grid.label("pageSizeLabel") : undefined
                }
                unstyled={props.unstyled}
                {...props.selectProps}
                data={optionsOf(sizes())}
                value={grid.pages.pageSize}
                onChange={(size, option) => {
                  props.selectProps?.onChange?.(size, option);
                  if (size !== null) grid.setPageSize(size);
                }}
              />
            </div>
          )}
        </Show>
        <Show when={footer().pagination !== "none"}>
          <div {...part("footerPagination")}>
            <Show when={!isNumbered() && footer().status.tells !== "page"}>
              <span>{pageText()}</span>
            </Show>
            <Pagination
              formatLabel={pageText}
              layout={isNumbered() ? "responsive" : "default"}
              size="var(--data-grid-toolbar-control-height)"
              unstyled={props.unstyled}
              withPages={isNumbered()}
              {...part("footerPages", () => props.paginationProps)}
              getControlProps={edgeProps}
              total={footer().pageCount}
              value={page()}
              onChange={(next) => {
                props.paginationProps?.onChange?.(next);
                grid.setPage(next - 1);
              }}
            />
          </div>
        </Show>
      </Show>
    </div>
  );
}

DataGridFooter.classes = {
  root: stableClass("DataGridFooter", "root"),
  footerStatus: stableClass("DataGridFooter", "footerStatus"),
  footerPageSize: stableClass("DataGridFooter", "footerPageSize"),
  footerPagination: stableClass("DataGridFooter", "footerPagination"),
  footerPages: stableClass("DataGridFooter", "footerPages"),
};
DataGridFooter.extend = extend<DataGridFooterProps>;
DataGridFooter.withProps = withProps(DataGridFooter);
