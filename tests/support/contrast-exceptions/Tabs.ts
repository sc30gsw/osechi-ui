import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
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
    ...[
      componentPart("TabsIndicator", rootPart, '[data-variant="enclosed"]'),
      componentPart("TabsPanel", rootPart, "[data-open]"),
      componentPart(
        "TabsTab",
        rootPart,
        '[data-selected]:not([data-indicated])[data-variant="enclosed"]',
      ),
    ].flatMap((part) => excused("edge", border, "--osechi-color-surface", bothSchemes, part)),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "6"),
      bothSchemes,
      componentPart(
        "TabsTab",
        rootPart,
        '[data-selected]:not([data-indicated])[data-variant="pill-compact"]',
      ),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      "--osechi-color-body",
      ["light"],
      componentPart("TabsTab", rootPart, '[data-selected][data-variant="pill-compact"]'),
    ),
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
