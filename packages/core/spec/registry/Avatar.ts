import { avatarSpec } from "#/spec/Avatar.ts";
import { avatarLook } from "#/spec/look/Avatar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const avatarRows = {
  Avatar: { function: { written: avatarSpec }, look: { written: avatarLook } },
  AvatarGroup: { coveredBy: "Avatar" },
} as const satisfies RegistryRows;

type Own = typeof avatarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
