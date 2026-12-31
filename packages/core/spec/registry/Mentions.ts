import { mentionsLook } from "#/spec/look/Mentions.ts";
import { mentionsSpec } from "#/spec/Mentions.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const mentionsRows = {
  Mentions: { function: { written: mentionsSpec }, look: { written: mentionsLook } },
  Mention: { coveredBy: "Mentions" },
} as const satisfies RegistryRows;

type Own = typeof mentionsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
