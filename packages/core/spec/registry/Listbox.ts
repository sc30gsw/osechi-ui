import { listboxSpec } from "#/spec/Listbox.ts";
import { listboxLook } from "#/spec/look/Listbox.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const listboxRows = {
  Listbox: { function: { written: listboxSpec }, look: { written: listboxLook } },
} as const satisfies RegistryRows;

type Own = typeof listboxRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
