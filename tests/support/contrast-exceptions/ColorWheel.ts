import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const colorWheelContrast: PartContrast = {
  exceptions: ["thumb", "thumb::before"].flatMap((part) =>
    excused(
      "edge",
      "white",
      "--osechi-color-body",
      ["light"],
      componentPart("ColorWheel", part, "default"),
    ),
  ),
};
