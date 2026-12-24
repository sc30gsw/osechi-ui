import { closeButtonLook } from "#/spec/look/CloseButton.ts";
import { closeButtonSpec } from "#/spec/CloseButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const closeButtonRows = {
  CloseButton: { function: { written: closeButtonSpec }, look: { written: closeButtonLook } },
  CloseIcon: { coveredBy: "CloseButton" },
} as const satisfies RegistryRows;

type Own = typeof closeButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
