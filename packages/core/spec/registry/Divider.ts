import { dividerSpec } from "#/spec/Divider.ts";
import { dividerLook } from "#/spec/look/Divider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dividerRows = {
  Divider: {
    function: { written: dividerSpec },
    look: { written: dividerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof dividerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
