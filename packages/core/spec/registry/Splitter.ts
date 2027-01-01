import { splitterLook } from "#/spec/look/Splitter.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { splitterSpec } from "#/spec/Splitter.ts";

export const splitterRows = {
  Splitter: { function: { written: splitterSpec }, look: { written: splitterLook } },
  SplitterPane: { coveredBy: "Splitter" },
} as const satisfies RegistryRows;

type Own = typeof splitterRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
