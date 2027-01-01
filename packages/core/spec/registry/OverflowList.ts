import { overflowListSpec } from "#/spec/OverflowList.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const overflowListRows = {
  OverflowList: { function: { written: overflowListSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof overflowListRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
