import { datesProviderSpec } from "#/spec/DatesProvider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const datesProviderRows = {
  DatesProvider: { function: { written: datesProviderSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof datesProviderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
