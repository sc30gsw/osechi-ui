import { stableClass } from "#/packages/core/src/stable-class.ts";
import { type PartContrast } from "#/tests/support/contrast-parts.ts";

export const iconButtonContrast: PartContrast = {
  labels: [stableClass("IconButton", "icon")],
};
