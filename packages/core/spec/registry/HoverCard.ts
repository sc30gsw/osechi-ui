import { hoverCardSpec } from "#/spec/HoverCard.ts";
import { hoverCardLook } from "#/spec/look/HoverCard.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const hoverCardRows = {
  HoverCard: { function: { written: hoverCardSpec }, look: { written: hoverCardLook } },
  HoverCardDropdown: { coveredBy: "HoverCard" },
  HoverCardGroup: { coveredBy: "HoverCard" },
  HoverCardTarget: { coveredBy: "HoverCard" },
} as const satisfies RegistryRows;

type Own = typeof hoverCardRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
