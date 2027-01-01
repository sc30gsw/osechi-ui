import { hueSliderSpec } from "#/spec/HueSlider.ts";
import { hueSliderLook } from "#/spec/look/HueSlider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const hueSliderRows = {
  HueSlider: { function: { written: hueSliderSpec }, look: { written: hueSliderLook } },
} as const satisfies RegistryRows;

type Own = typeof hueSliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
