import { radioLook } from "#/spec/look/Radio.ts";
import { radioSpec } from "#/spec/Radio.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const radioRows = {
  RadioIcon: { coveredBy: "Radio" },
  Radio: { function: { written: radioSpec }, look: { written: radioLook } },
  RadioCard: { coveredBy: "Radio" },
  RadioGroup: { coveredBy: "Radio" },
  RadioIndicator: { coveredBy: "Radio" },
} as const satisfies RegistryRows;

type Own = typeof radioRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
