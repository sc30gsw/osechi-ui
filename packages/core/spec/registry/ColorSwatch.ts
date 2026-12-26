import { colorSwatchLook } from "#/spec/look/ColorSwatch.ts";
import { colorSwatchSpec } from "#/spec/ColorSwatch.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const colorSwatchRows = {
  ColorSwatch: { function: { written: colorSwatchSpec }, look: { written: colorSwatchLook } },
} as const satisfies RegistryRows;

type Own = typeof colorSwatchRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
