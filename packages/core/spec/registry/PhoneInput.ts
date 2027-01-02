import { phoneInputLook } from "#/spec/look/PhoneInput.ts";
import { phoneInputSpec } from "#/spec/PhoneInput.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const phoneInputRows = {
  PhoneInput: { function: { written: phoneInputSpec }, look: { written: phoneInputLook } },
} as const satisfies RegistryRows;

type Own = typeof phoneInputRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
