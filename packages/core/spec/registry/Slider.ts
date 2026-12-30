import { sliderLook } from "#/spec/look/Slider.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { sliderSpec } from "#/spec/Slider.ts";

export const sliderRows = {
  Slider: { function: { written: sliderSpec }, look: { written: sliderLook } },
} as const satisfies RegistryRows;

type Own = typeof sliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
