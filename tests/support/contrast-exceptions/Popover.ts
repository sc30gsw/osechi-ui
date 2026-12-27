import {
  border,
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const popoverContrast: PartContrast = {
  exceptions: [rootPart, "arrow"].flatMap((part) =>
    excused(
      "edge",
      border,
      "--osechi-color-overlay",
      bothSchemes,
      componentPart("PopoverDropdown", part, "default"),
    ),
  ),
};
