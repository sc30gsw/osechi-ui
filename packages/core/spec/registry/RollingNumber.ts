import { rollingNumberLook } from "#/spec/look/RollingNumber.ts";
import { rollingNumberSpec } from "#/spec/RollingNumber.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const rollingNumberRows = {
  RollingNumber: {
    function: { written: rollingNumberSpec },
    look: { written: rollingNumberLook },
  },
} as const satisfies RegistryRows;

type Own = typeof rollingNumberRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
