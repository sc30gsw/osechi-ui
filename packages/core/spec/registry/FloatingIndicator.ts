import { floatingIndicatorLook } from "#/spec/look/FloatingIndicator.ts";
import { floatingIndicatorSpec } from "#/spec/FloatingIndicator.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const floatingIndicatorRows = {
  FloatingIndicator: {
    function: { written: floatingIndicatorSpec },
    look: { written: floatingIndicatorLook },
  },
} as const satisfies RegistryRows;

type Own = typeof floatingIndicatorRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
