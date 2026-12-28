import { nativeSelectLook } from "#/spec/look/NativeSelect.ts";
import { nativeSelectSpec } from "#/spec/NativeSelect.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const nativeSelectRows = {
  NativeSelect: { function: { written: nativeSelectSpec }, look: { written: nativeSelectLook } },
} as const satisfies RegistryRows;

type Own = typeof nativeSelectRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
