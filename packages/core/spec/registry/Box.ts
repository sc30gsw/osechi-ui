import { boxSpec } from "#/spec/Box.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const boxRows = {
  Box: { function: { written: boxSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof boxRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
