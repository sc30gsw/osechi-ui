import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const flatTreeNodeContrast: PartContrast = {
  exceptions: ["line", "root::before"].flatMap((part) =>
    excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("FlatTreeNode", part, "default"),
    ),
  ),
};
