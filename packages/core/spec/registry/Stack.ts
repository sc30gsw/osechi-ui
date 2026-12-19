import { stackSpec } from "#/spec/Stack.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const stackRows = {
  Stack: { function: { written: stackSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof stackRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
