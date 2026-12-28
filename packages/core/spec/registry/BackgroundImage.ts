import { backgroundImageSpec } from "#/spec/BackgroundImage.ts";
import { backgroundImageLook } from "#/spec/look/BackgroundImage.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const backgroundImageRows = {
  BackgroundImage: {
    function: { written: backgroundImageSpec },
    look: { written: backgroundImageLook },
  },
} as const satisfies RegistryRows;

type Own = typeof backgroundImageRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
