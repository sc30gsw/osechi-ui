import { osechiProviderSpec } from "#/spec/OsechiProvider.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const osechiProviderRows = {
  OsechiProvider: {
    function: { written: osechiProviderSpec, completedBy: "step 14" },
    look: "draws none",
  },
} as const satisfies RegistryRows;

type Own = typeof osechiProviderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
