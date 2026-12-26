import { progressLook } from "#/spec/look/Progress.ts";
import { progressSpec } from "#/spec/Progress.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const progressRows = {
  Progress: { function: { written: progressSpec }, look: { written: progressLook } },
  ProgressLabel: { coveredBy: "Progress" },
  ProgressRoot: { coveredBy: "Progress" },
  ProgressSection: { coveredBy: "Progress" },
} as const satisfies RegistryRows;

type Own = typeof progressRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
