import { skipLinkLook } from "#/spec/look/SkipLink.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { skipLinkSpec } from "#/spec/SkipLink.ts";

export const skipLinkRows = {
  SkipLink: { function: { written: skipLinkSpec }, look: { written: skipLinkLook } },
} as const satisfies RegistryRows;

type Own = typeof skipLinkRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
