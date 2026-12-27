import { quarterLevelGroupSpec } from "#/spec/QuarterLevelGroup.ts";
import { quarterLevelGroupLook } from "#/spec/look/QuarterLevelGroup.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const quarterLevelGroupRows = {
  QuarterLevelGroup: {
    function: { written: quarterLevelGroupSpec },
    look: { written: quarterLevelGroupLook },
  },
} as const satisfies RegistryRows;

type Own = typeof quarterLevelGroupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
