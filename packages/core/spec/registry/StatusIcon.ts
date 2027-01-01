import { statusIconLook } from "#/spec/look/StatusIcon.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { statusIconSpec } from "#/spec/StatusIcon.ts";

export const statusIconRows = {
  StatusIcon: { function: { written: statusIconSpec }, look: { written: statusIconLook } },
} as const satisfies RegistryRows;

type Own = typeof statusIconRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
