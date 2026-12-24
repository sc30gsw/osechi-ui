import { createDelayedHoverSpec } from "#/spec/createDelayedHover.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createDelayedHoverRows = {
  createDelayedHover: { function: { written: createDelayedHoverSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createDelayedHoverRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
