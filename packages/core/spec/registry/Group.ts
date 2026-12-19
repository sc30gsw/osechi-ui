import { groupSpec } from "#/spec/Group.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const groupRows = {
  Group: { function: { written: groupSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof groupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
