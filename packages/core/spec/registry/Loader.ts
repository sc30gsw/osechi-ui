import { loaderLook } from "#/spec/look/Loader.ts";
import { loaderSpec } from "#/spec/Loader.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const loaderRows = {
  Loader: { function: { written: loaderSpec }, look: { written: loaderLook } },
} as const satisfies RegistryRows;

type Own = typeof loaderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
