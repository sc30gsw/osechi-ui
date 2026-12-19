import { containerSpec } from "#/spec/Container.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const containerRows = {
  Container: { function: { written: containerSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof containerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
