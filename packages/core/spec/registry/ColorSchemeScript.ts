import { colorSchemeScriptSpec } from "#/spec/ColorSchemeScript.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const colorSchemeScriptRows = {
  ColorSchemeScript: { function: { written: colorSchemeScriptSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof colorSchemeScriptRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
