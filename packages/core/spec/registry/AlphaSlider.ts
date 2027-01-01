import { alphaSliderSpec } from "#/spec/AlphaSlider.ts";
import { alphaSliderLook } from "#/spec/look/AlphaSlider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const alphaSliderRows = {
  AlphaSlider: { function: { written: alphaSliderSpec }, look: { written: alphaSliderLook } },
} as const satisfies RegistryRows;

type Own = typeof alphaSliderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
