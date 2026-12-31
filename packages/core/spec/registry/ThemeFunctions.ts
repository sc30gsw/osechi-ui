import type { RegistryRows } from "#/spec/registry.ts";
import { themeFunctionsSpec } from "#/spec/ThemeFunctions.ts";

export const themeFunctionsRows = {
  ThemeFunctions: { function: { written: themeFunctionsSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof themeFunctionsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
