import { rangeSliderLook } from "#/spec/look/RangeSlider.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { rangeSliderSpec } from "#/spec/RangeSlider.ts";

export const rangeSliderRows = {
  RangeSlider: { function: { written: rangeSliderSpec }, look: { written: rangeSliderLook } },
} as const satisfies RegistryRows;

type Own = typeof rangeSliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
