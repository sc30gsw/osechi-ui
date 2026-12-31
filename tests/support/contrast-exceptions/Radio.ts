import { paletteToken } from "#/packages/core/src/color-table.ts";
import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

export const radioContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("Radio", "radio", "default"),
    ),
    ...excused(
      "edge",
      paletteToken("primary", "6"),
      paletteToken("primary", "1"),
      ["light"],
      componentPart(
        "RadioCard",
        rootPart,
        ":is([data-checked], [data-indeterminate]):not(:focus-visible)",
      ),
    ),
  ],
  drawnOverAPart: [
    { component: "Radio", name: "icon", part: "radio", shownIn: ":checked" },
    { component: "RadioIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
