import { emptyStateSpec } from "#/spec/EmptyState.ts";
import { emptyStateLook } from "#/spec/look/EmptyState.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const emptyStateRows = {
  EmptyState: { function: { written: emptyStateSpec }, look: { written: emptyStateLook } },
  EmptyStateActions: { coveredBy: "EmptyState" },
  EmptyStateDescription: { coveredBy: "EmptyState" },
  EmptyStateIndicator: { coveredBy: "EmptyState" },
  EmptyStateTitle: { coveredBy: "EmptyState" },
} as const satisfies RegistryRows;

type Own = typeof emptyStateRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
