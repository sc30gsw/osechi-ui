import { slideConfirmLook } from "#/spec/look/SlideConfirm.ts";
import { slideConfirmSpec } from "#/spec/SlideConfirm.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const slideConfirmRows = {
  SlideConfirm: {
    function: { written: slideConfirmSpec },
    look: { written: slideConfirmLook },
  },
} as const satisfies RegistryRows;

type Own = typeof slideConfirmRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
