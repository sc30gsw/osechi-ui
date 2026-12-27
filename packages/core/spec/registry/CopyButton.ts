import { copyButtonSpec } from "#/spec/CopyButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const copyButtonRows = {
  CopyButton: { function: { written: copyButtonSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof copyButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
