import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const splitterContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-raised",
      bothSchemes,
      componentPart("Splitter", "thumb", "default"),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-raised",
      bothSchemes,
      componentPart("Splitter", "thumb", ":hover:not([data-disabled])"),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-default-hover",
      bothSchemes,
      componentPart("Splitter", "thumb", "[data-active]"),
    ),
  ],
};
