import type { DataGridPagination } from "#/src/types.ts";

export type FooterStatusFormat = "compact" | "long";

export type FooterPagination = "pages" | "arrows" | "none";

export type GridPages = DataGridPagination & {
  readonly isPaged: boolean;
  readonly pageCount: number | undefined;
  readonly rowCount: number | undefined;
  readonly hasFullPage: boolean;
};

type FooterSettings = {
  readonly hideWithOnePage: boolean | undefined;
  readonly pageSizeOptions: readonly number[];
  readonly pagination: FooterPagination;
  readonly withPageSize: boolean | undefined;
};

type FooterStatus =
  | { readonly tells: "page" }
  | { readonly tells: "rows"; readonly count: number }
  | { readonly tells: "range"; readonly from: number; readonly to: number; readonly total: number };

type Footer = {
  readonly pageCount: number;
  readonly pageSizes: readonly number[] | undefined;
  readonly pagination: FooterPagination;
  readonly status: FooterStatus;
};

function statusOf(pages: GridPages, isWhole: boolean): FooterStatus {
  if (pages.rowCount === undefined) return { tells: "page" };
  if (isWhole || pages.rowCount === 0) return { tells: "rows", count: pages.rowCount };
  const before = pages.pageIndex === 0 ? 0 : pages.pageIndex * pages.pageSize;
  return {
    tells: "range",
    from: before + 1,
    to: Math.min(before + pages.pageSize, pages.rowCount),
    total: pages.rowCount,
  };
}

function paginationOf(pages: GridPages, asked: FooterPagination): FooterPagination {
  return asked === "pages" && pages.pageCount === undefined ? "arrows" : asked;
}

export function withSize(sizes: readonly number[], size: number): readonly number[] {
  return sizes.includes(size) ? sizes : sizes.concat(size).sort((one, other) => one - other);
}

function choosesSize(pages: GridPages, settings: FooterSettings, hidesPages: boolean): boolean {
  if (!pages.isPaged || settings.withPageSize !== true || settings.pagination === "none") {
    return false;
  }
  return (
    !hidesPages ||
    settings.pageSizeOptions.some((size) => size < (pages.rowCount ?? Number.POSITIVE_INFINITY))
  );
}

export function footerOf(pages: GridPages, settings: FooterSettings): Footer {
  const pageCount = Math.max(1, pages.pageCount ?? pages.pageIndex + (pages.hasFullPage ? 2 : 1));
  const hidesPages =
    settings.hideWithOnePage === true &&
    pages.pageCount !== undefined &&
    pages.pageIndex === 0 &&
    pageCount === 1;
  return {
    pageCount,
    pageSizes: choosesSize(pages, settings, hidesPages)
      ? withSize(settings.pageSizeOptions, pages.pageSize)
      : undefined,
    pagination: pages.isPaged && !hidesPages ? paginationOf(pages, settings.pagination) : "none",
    status: statusOf(pages, !pages.isPaged || hidesPages),
  };
}
