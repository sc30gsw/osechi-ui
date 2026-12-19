import { unstyledButtonLook } from "#/spec/look/UnstyledButton.ts";
import { unstyledButtonSpec } from "#/spec/UnstyledButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const unstyledButtonRows = {
  UnstyledButton: {
    function: { written: unstyledButtonSpec },
    look: { written: unstyledButtonLook },
  },
} as const satisfies RegistryRows;

type Own = typeof unstyledButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
