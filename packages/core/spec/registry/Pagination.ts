import { paginationLook } from "#/spec/look/Pagination.ts";
import { paginationSpec } from "#/spec/Pagination.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const paginationRows = {
  Pagination: { function: { written: paginationSpec }, look: { written: paginationLook } },
  PaginationControl: { coveredBy: "Pagination" },
  PaginationDots: { coveredBy: "Pagination" },
  PaginationFirst: { coveredBy: "Pagination" },
  PaginationItems: { coveredBy: "Pagination" },
  PaginationLabel: { coveredBy: "Pagination" },
  PaginationLast: { coveredBy: "Pagination" },
  PaginationNext: { coveredBy: "Pagination" },
  PaginationPrevious: { coveredBy: "Pagination" },
  PaginationRoot: { coveredBy: "Pagination" },
} as const satisfies RegistryRows;

type Own = typeof paginationRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
