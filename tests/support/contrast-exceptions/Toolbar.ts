import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  border,
  bothSchemes,
  excused,
  type PartContrast,
  rootOf,
} from "#/tests/support/contrast-parts.ts";

export const toolbarContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Toolbar")),
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      rootOf("ToolbarDivider"),
    ),
  ],
  labels: [
    `${stableClass("ToolbarToggle", "root")}[data-active]`,
    `${stableClass("ToolbarToggleItem", "root")}[data-active]`,
  ],
};
