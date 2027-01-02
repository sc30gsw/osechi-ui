import { passwordInputLook } from "#/spec/look/PasswordInput.ts";
import { passwordInputSpec } from "#/spec/PasswordInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const passwordInputRows = {
  PasswordInput: { function: { written: passwordInputSpec }, look: { written: passwordInputLook } },
} as const satisfies RegistryRows;

type Own = typeof passwordInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
