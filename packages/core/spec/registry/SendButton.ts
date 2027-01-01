import { sendButtonLook } from "#/spec/look/SendButton.ts";
import { sendButtonSpec } from "#/spec/SendButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const sendButtonRows = {
  SendButton: {
    function: { written: sendButtonSpec },
    look: { written: sendButtonLook },
  },
} as const satisfies RegistryRows;

type Own = typeof sendButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
