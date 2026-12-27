import { decadeLevelGroupSpec } from "#/spec/DecadeLevelGroup.ts";
import { decadeLevelGroupLook } from "#/spec/look/DecadeLevelGroup.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const decadeLevelGroupRows = {
  DecadeLevelGroup: {
    function: { written: decadeLevelGroupSpec },
    look: { written: decadeLevelGroupLook },
  },
} as const satisfies RegistryRows;

type Own = typeof decadeLevelGroupRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
