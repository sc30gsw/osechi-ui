import type { RegistryRows } from "#/spec/registry.ts";
import { timeValueSpec } from "#/spec/TimeValue.ts";

export const timeValueRows = {
  TimeValue: { function: { written: timeValueSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof timeValueRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
