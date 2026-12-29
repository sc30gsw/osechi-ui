import { timelineLook } from "#/spec/look/Timeline.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { timelineSpec } from "#/spec/Timeline.ts";

export const timelineRows = {
  Timeline: { function: { written: timelineSpec }, look: { written: timelineLook } },
  TimelineItem: { coveredBy: "Timeline" },
} as const satisfies RegistryRows;

type Own = typeof timelineRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
