import { quartersListSpec } from "#/spec/QuartersList.ts";
import { quartersListLook } from "#/spec/look/QuartersList.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const quartersListRows = {
  QuartersList: { function: { written: quartersListSpec }, look: { written: quartersListLook } },
} as const satisfies RegistryRows;

type Own = typeof quartersListRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
