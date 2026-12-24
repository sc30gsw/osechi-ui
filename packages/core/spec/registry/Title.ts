import { titleLook } from "#/spec/look/Title.ts";
import { titleSpec } from "#/spec/Title.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const titleRows = {
  Title: { function: { written: titleSpec }, look: { written: titleLook } },
} as const satisfies RegistryRows;

type Own = typeof titleRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
