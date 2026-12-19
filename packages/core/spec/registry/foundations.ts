import { foundationsLook } from "#/spec/look/foundations.ts";
import { foundationsSpec } from "#/spec/foundations.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const foundationsRows = {
  foundations: { function: { written: foundationsSpec }, look: { written: foundationsLook } },
  Transition: { coveredBy: "foundations" },
} as const satisfies RegistryRows;

type Own = typeof foundationsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
