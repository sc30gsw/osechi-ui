import { holdConfirmLook } from "#/spec/look/HoldConfirm.ts";
import { holdConfirmSpec } from "#/spec/HoldConfirm.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const holdConfirmRows = {
  HoldConfirm: {
    function: { written: holdConfirmSpec },
    look: { written: holdConfirmLook },
  },
} as const satisfies RegistryRows;

type Own = typeof holdConfirmRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
