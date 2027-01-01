import { swipeActionsLook } from "#/spec/look/SwipeActions.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { swipeActionsSpec } from "#/spec/SwipeActions.ts";

export const swipeActionsRows = {
  SwipeActions: { function: { written: swipeActionsSpec }, look: { written: swipeActionsLook } },
  SwipeActionsRow: { coveredBy: "SwipeActions" },
  SwipeActionsContent: { coveredBy: "SwipeActions" },
  SwipeActionsActions: { coveredBy: "SwipeActions" },
  SwipeActionsAction: { coveredBy: "SwipeActions" },
} as const satisfies RegistryRows;

type Own = typeof swipeActionsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
