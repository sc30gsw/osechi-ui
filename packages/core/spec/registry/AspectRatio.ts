import { aspectRatioSpec } from "#/spec/AspectRatio.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const aspectRatioRows = {
  AspectRatio: { function: { written: aspectRatioSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof aspectRatioRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
