import { semiCircleProgressLook } from "#/spec/look/SemiCircleProgress.ts";
import { semiCircleProgressSpec } from "#/spec/SemiCircleProgress.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const semiCircleProgressRows = {
  SemiCircleProgress: {
    function: { written: semiCircleProgressSpec },
    look: { written: semiCircleProgressLook },
  },
} as const satisfies RegistryRows;

type Own = typeof semiCircleProgressRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
