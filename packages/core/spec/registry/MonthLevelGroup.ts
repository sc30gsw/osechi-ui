import { monthLevelGroupSpec } from "#/spec/MonthLevelGroup.ts";
import { monthLevelGroupLook } from "#/spec/look/MonthLevelGroup.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const monthLevelGroupRows = {
  MonthLevelGroup: {
    function: { written: monthLevelGroupSpec },
    look: { written: monthLevelGroupLook },
  },
} as const satisfies RegistryRows;

type Own = typeof monthLevelGroupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
