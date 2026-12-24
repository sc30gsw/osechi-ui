import { skeletonLook } from "#/spec/look/Skeleton.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { skeletonSpec } from "#/spec/Skeleton.ts";

export const skeletonRows = {
  Skeleton: { function: { written: skeletonSpec }, look: { written: skeletonLook } },
} as const satisfies RegistryRows;

type Own = typeof skeletonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
