import { selectLook } from "#/spec/look/Select.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { selectSpec } from "#/spec/Select.ts";

export const selectRows = {
  Select: { function: { written: selectSpec }, look: { written: selectLook } },
} as const satisfies RegistryRows;

type Own = typeof selectRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
