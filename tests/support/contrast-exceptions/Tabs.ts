import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootOf,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const tabsContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-body", bothSchemes, rootOf("TabsList")),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("TabsTab", rootPart, ':not([data-selected]):not([data-variant="outline"])'),
    ),
  ],
  labels: ["label", "tabSection"].flatMap((part) => {
    const own = stableClass("TabsTab", part);
    return [own, `${own} *`];
  }),
};
