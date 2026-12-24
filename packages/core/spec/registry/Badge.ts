import { badgeSpec } from "#/spec/Badge.ts";
import { badgeLook } from "#/spec/look/Badge.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const badgeRows = {
  Badge: { function: { written: badgeSpec }, look: { written: badgeLook } },
} as const satisfies RegistryRows;

type Own = typeof badgeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
