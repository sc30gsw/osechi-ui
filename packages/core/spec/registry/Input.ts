import { inputLook } from "#/spec/look/Input.ts";
import { inputSpec } from "#/spec/Input.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const inputRows = {
  Input: { function: { written: inputSpec }, look: { written: inputLook } },
  InputClearButton: { coveredBy: "Input" },
  InputDescription: { coveredBy: "Input" },
  InputError: { coveredBy: "Input" },
  InputLabel: { coveredBy: "Input" },
  InputPlaceholder: { coveredBy: "Input" },
  InputSuccess: { coveredBy: "Input" },
  InputWrapper: { coveredBy: "Input" },
} as const satisfies RegistryRows;

type Own = typeof inputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
