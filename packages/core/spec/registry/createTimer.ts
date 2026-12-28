import { createTimerSpec } from "#/spec/createTimer.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createTimerRows = {
  createTimer: { function: { written: createTimerSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createTimerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
