import { flexSpec } from "#/spec/Flex.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const flexRows = {
  Flex: { function: { written: flexSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof flexRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
