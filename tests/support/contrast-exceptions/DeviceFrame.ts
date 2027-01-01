import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const deviceFrameContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart("DeviceFrame", "frame", '[data-device="browser"]'),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      componentPart("DeviceFrame", "bar", "default"),
    ),
  ],
};
