import { createMenubarSpec } from "#/spec/createMenubar.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createMenubarRows = {
  createMenubar: { function: { written: createMenubarSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createMenubarRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
