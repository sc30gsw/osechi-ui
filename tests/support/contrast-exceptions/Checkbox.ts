import { paletteToken } from "#/packages/core/src/color-table.ts";
import {
  componentPart,
  excused,
  type PartContrast,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

export const checkboxContrast: PartContrast = {
  exceptions: excused(
    "edge",
    paletteToken("primary", "6"),
    paletteToken("primary", "1"),
    ["light"],
    componentPart(
      "CheckboxCard",
      rootPart,
      ":is([data-checked], [data-indeterminate]):not(:focus-visible)",
    ),
  ),
  drawnOverAPart: [
    { component: "Checkbox", name: "icon", part: "input", shownIn: ":checked" },
    { component: "Checkbox", name: "icon", part: "input", shownIn: "[data-indeterminate]" },
    { component: "CheckboxIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
