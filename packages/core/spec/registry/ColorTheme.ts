import { colorFunctionsSpec } from "#/spec/ColorFunctions.ts";
import { colorThemeSpec } from "#/spec/ColorTheme.ts";
import type { RegistryRows } from "#/spec/registry.ts";

const bothFiles = {
  reference: {
    ...colorThemeSpec.reference,
    exports: [...colorFunctionsSpec.reference.exports, ...colorThemeSpec.reference.exports],
  },
  entries: [...colorFunctionsSpec.entries, ...colorThemeSpec.entries],
} as const;

export const colorThemeRows = {
  ColorTheme: { function: { written: bothFiles }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof colorThemeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
