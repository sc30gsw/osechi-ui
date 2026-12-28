import { affixSpec } from "#/spec/Affix.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const affixRows = {
  Affix: { function: { written: affixSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof affixRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
