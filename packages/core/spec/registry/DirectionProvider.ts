import { directionProviderSpec } from "#/spec/DirectionProvider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const directionProviderRows = {
  DirectionProvider: { function: { written: directionProviderSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof directionProviderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
