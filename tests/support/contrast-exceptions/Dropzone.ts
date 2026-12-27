import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootOf,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const dropzoneContrast: PartContrast = {
  exceptions: [
    ...excused("edge", border, "--osechi-color-surface", bothSchemes, rootOf("Dropzone")),
    ...excused(
      "edge",
      border,
      "--osechi-color-surface-secondary",
      bothSchemes,
      componentPart(
        "Dropzone",
        rootPart,
        "[data-activate-on-click]:not([data-loading]):not([data-accept], [data-reject]):hover",
      ),
    ),
  ],
};
