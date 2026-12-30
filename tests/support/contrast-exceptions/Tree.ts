import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const treeContrast: PartContrast = {
  exceptions: ["node::before", "node::after"].flatMap((part) =>
    excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("Tree", part, "default"),
    ),
  ),
};
