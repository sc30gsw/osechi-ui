import { yearLevelGroupSpec } from "#/spec/YearLevelGroup.ts";
import { yearLevelGroupLook } from "#/spec/look/YearLevelGroup.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const yearLevelGroupRows = {
  YearLevelGroup: {
    function: { written: yearLevelGroupSpec },
    look: { written: yearLevelGroupLook },
  },
} as const satisfies RegistryRows;

type Own = typeof yearLevelGroupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
