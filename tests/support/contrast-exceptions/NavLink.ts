import { stableClass } from "#/packages/core/src/stable-class.ts";
import { type PartContrast } from "#/tests/support/contrast-parts.ts";

export const navLinkContrast: PartContrast = {
  labelsUnder: {
    condition: ':is([data-active], [aria-current="page"])',
    labels: ["description", "label", "section"].map((part) => stableClass("NavLink", part)),
  },
};
