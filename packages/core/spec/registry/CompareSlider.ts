import { compareSliderLook } from "#/spec/look/CompareSlider.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { compareSliderSpec } from "#/spec/CompareSlider.ts";

export const compareSliderRows = {
  CompareSlider: { function: { written: compareSliderSpec }, look: { written: compareSliderLook } },
} as const satisfies RegistryRows;

type Own = typeof compareSliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
