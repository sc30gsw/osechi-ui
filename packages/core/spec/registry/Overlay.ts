import { overlayLook } from "#/spec/look/Overlay.ts";
import { overlaySpec } from "#/spec/Overlay.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const overlayRows = {
  Overlay: { function: { written: overlaySpec }, look: { written: overlayLook } },
} as const satisfies RegistryRows;

type Own = typeof overlayRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
