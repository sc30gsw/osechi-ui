import { stableClass } from "#/packages/core/src/stable-class.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";

export const tableOfContentsContrast: PartContrast = {
  labels: [`${stableClass("TableOfContents", "control")}[data-active]`],
};
