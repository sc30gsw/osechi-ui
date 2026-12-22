import { colorThemeSpec } from "#/spec/ColorTheme.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const colorThemeRows = {
  ColorTheme: { function: { written: colorThemeSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof colorThemeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
