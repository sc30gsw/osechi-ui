import { scrollAreaLook } from "#/spec/look/ScrollArea.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { scrollAreaSpec } from "#/spec/ScrollArea.ts";

export const scrollAreaRows = {
  ScrollArea: { function: { written: scrollAreaSpec }, look: { written: scrollAreaLook } },
  ScrollAreaAutosize: { coveredBy: "ScrollArea" },
} as const satisfies RegistryRows;

type Own = typeof scrollAreaRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
