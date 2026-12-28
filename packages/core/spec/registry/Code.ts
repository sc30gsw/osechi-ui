import { codeSpec } from "#/spec/Code.ts";
import { codeLook } from "#/spec/look/Code.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const codeRows = {
  Code: {
    function: { written: codeSpec },
    look: { written: codeLook },
  },
} as const satisfies RegistryRows;

type Own = typeof codeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
