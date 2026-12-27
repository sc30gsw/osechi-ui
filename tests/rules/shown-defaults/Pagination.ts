import type * as Library from "#/packages/core/src/index.ts";

export const paginationDefaults = {
  Pagination: {
    gap: "4",
    startValue: "1",
    withControls: "true",
    withPages: "true",
  },
  PaginationControl: { component: '"button"', withPadding: "true" },
  PaginationFirst: { component: '"button"' },
  PaginationLast: { component: '"button"' },
  PaginationNext: { component: '"button"' },
  PaginationPrevious: { component: '"button"' },
  PaginationRoot: { boundaries: "1", siblings: "1", startValue: "1", total: "0" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
