import { spaceSpec } from "#/spec/Space.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const spaceRows = {
  Space: { function: { written: spaceSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof spaceRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
