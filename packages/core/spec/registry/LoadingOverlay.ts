import { loadingOverlaySpec } from "#/spec/LoadingOverlay.ts";
import { loadingOverlayLook } from "#/spec/look/LoadingOverlay.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const loadingOverlayRows = {
  LoadingOverlay: {
    function: { written: loadingOverlaySpec },
    look: { written: loadingOverlayLook },
  },
} as const satisfies RegistryRows;

type Own = typeof loadingOverlayRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
