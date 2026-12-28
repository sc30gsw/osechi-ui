import { numberFormatterSpec } from "#/spec/NumberFormatter.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const numberFormatterRows = {
  NumberFormatter: { function: { written: numberFormatterSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof numberFormatterRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
