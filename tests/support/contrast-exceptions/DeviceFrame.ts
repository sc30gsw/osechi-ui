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
      "--osechi-color-gray-3",
      bothSchemes,
      componentPart("DeviceFrame", "frame", "default"),
    ),
  ],
};
