import { colorWheelLook } from "#/spec/look/ColorWheel.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { colorWheelSpec } from "#/spec/ColorWheel.ts";

export const colorWheelRows = {
  ColorWheel: { function: { written: colorWheelSpec }, look: { written: colorWheelLook } },
} as const satisfies RegistryRows;

type Own = typeof colorWheelRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
