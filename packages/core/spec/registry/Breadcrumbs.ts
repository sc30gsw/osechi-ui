import { breadcrumbsLook } from "#/spec/look/Breadcrumbs.ts";
import { breadcrumbsSpec } from "#/spec/Breadcrumbs.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const breadcrumbsRows = {
  Breadcrumbs: { function: { written: breadcrumbsSpec }, look: { written: breadcrumbsLook } },
  BreadcrumbsEllipsis: { coveredBy: "Breadcrumbs" },
} as const satisfies RegistryRows;

type Own = typeof breadcrumbsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
