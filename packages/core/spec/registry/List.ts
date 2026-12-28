import { listSpec } from "#/spec/List.ts";
import { listLook } from "#/spec/look/List.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const listRows = {
  List: { function: { written: listSpec }, look: { written: listLook } },
  ListItem: { coveredBy: "List" },
} as const satisfies RegistryRows;

type Own = typeof listRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
