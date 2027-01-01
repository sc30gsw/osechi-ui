import { cascaderLook } from "#/spec/look/Cascader.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { cascaderSpec } from "#/spec/Cascader.ts";

export const cascaderRows = {
  Cascader: { function: { written: cascaderSpec }, look: { written: cascaderLook } },
} as const satisfies RegistryRows;

type Own = typeof cascaderRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
