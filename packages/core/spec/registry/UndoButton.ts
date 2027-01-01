import { undoButtonLook } from "#/spec/look/UndoButton.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { undoButtonSpec } from "#/spec/UndoButton.ts";

export const undoButtonRows = {
  UndoButton: {
    function: { written: undoButtonSpec },
    look: { written: undoButtonLook },
  },
} as const satisfies RegistryRows;

type Own = typeof undoButtonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
