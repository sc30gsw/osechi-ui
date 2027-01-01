import { stableClass } from "#/packages/core/src/stable-class.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";

export const undoButtonContrast: PartContrast = {
  labels: [stableClass("UndoButton", "text"), stableClass("UndoButton", "seconds")],
};
