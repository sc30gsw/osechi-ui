import { imageLook } from "#/spec/look/Image.ts";
import { imageSpec } from "#/spec/Image.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const imageRows = {
  Image: { function: { written: imageSpec }, look: { written: imageLook } },
} as const satisfies RegistryRows;

type Own = typeof imageRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
