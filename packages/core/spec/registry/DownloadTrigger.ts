import { downloadTriggerSpec } from "#/spec/DownloadTrigger.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const downloadTriggerRows = {
  DownloadTrigger: { function: { written: downloadTriggerSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof downloadTriggerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
