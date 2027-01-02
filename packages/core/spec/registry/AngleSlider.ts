import { angleSliderLook } from "#/spec/look/AngleSlider.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { angleSliderSpec } from "#/spec/AngleSlider.ts";

export const angleSliderRows = {
  AngleSlider: { function: { written: angleSliderSpec }, look: { written: angleSliderLook } },
} as const satisfies RegistryRows;

type Own = typeof angleSliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
